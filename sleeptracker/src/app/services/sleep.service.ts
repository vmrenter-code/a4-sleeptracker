import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { SleepData } from '../data/sleep-data';
import { OvernightSleepData } from '../data/overnight-sleep-data';
import { StanfordSleepinessData } from '../data/stanford-sleepiness-data';
import { StorageService } from './storage.service';

export interface SleepSettings {
	sleepGoalHours:number;
}

export interface ChartPoint {
	label:string;
	value:number;
	highlight?:boolean;
	display?:string;
	color?:string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

@Injectable({
	providedIn: 'root'
})
export class SleepService {
	public static AllSleepData:SleepData[] = [];
	public static AllOvernightData:OvernightSleepData[] = [];
	public static AllSleepinessData:StanfordSleepinessData[] = [];

	public activeSleepStart:Date | null = null;
	public settings:SleepSettings = { sleepGoalHours: 8 };

	public readonly changes$ = new BehaviorSubject<void>(undefined);

	constructor(private storage:StorageService) {}

	async init():Promise<void> {
		const overnight = (await this.storage.get<any[]>(StorageService.Keys.overnight)) ?? [];
		const sleepiness = (await this.storage.get<any[]>(StorageService.Keys.sleepiness)) ?? [];
		SleepService.AllOvernightData = overnight.map(OvernightSleepData.fromJSON);
		SleepService.AllSleepinessData = sleepiness.map(StanfordSleepinessData.fromJSON);

		const active = await this.storage.get<string>(StorageService.Keys.activeSleep);
		this.activeSleepStart = active ? new Date(active) : null;
		const settings = await this.storage.get<SleepSettings>(StorageService.Keys.settings);
		if (settings) {
			this.settings = { ...this.settings, ...settings };
		}
		this.rebuildCombined();
	}

	private rebuildCombined() {
		const newestFirst = (a:SleepData, b:SleepData) => b.sortTime.getTime() - a.sortTime.getTime();
		SleepService.AllOvernightData.sort(newestFirst);
		SleepService.AllSleepinessData.sort(newestFirst);
		SleepService.AllSleepData = [...SleepService.AllOvernightData, ...SleepService.AllSleepinessData].sort(newestFirst);
	}

	private async saveLogs():Promise<void> {
		this.rebuildCombined();
		this.changes$.next();
		await this.storage.set(StorageService.Keys.overnight, SleepService.AllOvernightData.map(d => d.toJSON()));
		await this.storage.set(StorageService.Keys.sleepiness, SleepService.AllSleepinessData.map(d => d.toJSON()));
	}

	public async logOvernightData(sleepData:OvernightSleepData) {
		SleepService.AllOvernightData.push(sleepData);
		await this.saveLogs();
	}

	public async logSleepinessData(sleepData:StanfordSleepinessData) {
		SleepService.AllSleepinessData.push(sleepData);
		await this.saveLogs();
	}

	public async update(entry:SleepData):Promise<SleepData | undefined> {
		const list:SleepData[] = entry instanceof OvernightSleepData ? SleepService.AllOvernightData : SleepService.AllSleepinessData;
		const index = list.findIndex(d => d.id === entry.id);
		if (index === -1) {
			return undefined;
		}
		const previous = list[index];
		list[index] = entry;
		await this.saveLogs();
		return previous;
	}

	public async delete(id:string):Promise<SleepData | undefined> {
		let removed:SleepData | undefined = SleepService.AllOvernightData.find(d => d.id === id);
		if (removed) {
			SleepService.AllOvernightData = SleepService.AllOvernightData.filter(d => d.id !== id);
		} else {
			removed = SleepService.AllSleepinessData.find(d => d.id === id);
			SleepService.AllSleepinessData = SleepService.AllSleepinessData.filter(d => d.id !== id);
		}
		await this.saveLogs();
		return removed;
	}

	public async restore(entry:SleepData) {
		if (entry instanceof OvernightSleepData) {
			await this.logOvernightData(entry);
		} else if (entry instanceof StanfordSleepinessData) {
			await this.logSleepinessData(entry);
		}
	}

	public async clearAll() {
		SleepService.AllOvernightData = [];
		SleepService.AllSleepinessData = [];
		await this.cancelSleep();
		await this.saveLogs();
	}

	public async loadSampleData():Promise<SleepData[]> {
		const added = this.addDefaultData();
		await this.saveLogs();
		return added;
	}

	public async deleteMany(ids:string[]) {
		const remove = new Set(ids);
		SleepService.AllOvernightData = SleepService.AllOvernightData.filter(d => !remove.has(d.id));
		SleepService.AllSleepinessData = SleepService.AllSleepinessData.filter(d => !remove.has(d.id));
		await this.saveLogs();
	}

	get hasAnyData():boolean {
		return SleepService.AllOvernightData.length > 0 || SleepService.AllSleepinessData.length > 0;
	}

	public async saveSettings(settings:Partial<SleepSettings>) {
		this.settings = { ...this.settings, ...settings };
		this.changes$.next();
		await this.storage.set(StorageService.Keys.settings, this.settings);
	}

	public async startSleep(at:Date = new Date()) {
		this.activeSleepStart = at;
		this.changes$.next();
		await this.storage.set(StorageService.Keys.activeSleep, at.toISOString());
	}

	public async cancelSleep() {
		this.activeSleepStart = null;
		this.changes$.next();
		await this.storage.remove(StorageService.Keys.activeSleep);
	}

	public async endSleep(quality:number = 0, note:string = ''):Promise<OvernightSleepData | null> {
		if (!this.activeSleepStart) {
			return null;
		}
		const entry = new OvernightSleepData(this.activeSleepStart, new Date(), quality, note);
		this.activeSleepStart = null;
		await this.storage.remove(StorageService.Keys.activeSleep);
		await this.logOvernightData(entry);
		return entry;
	}

	get lastNight():OvernightSleepData | undefined {
		return SleepService.AllOvernightData[0];
	}

	get hasLoggedToday():boolean {
		const last = this.lastNight;
		return !!last && SleepService.isSameDay(last.sleepEnd, new Date());
	}

	get todaysSleepiness():StanfordSleepinessData[] {
		const now = new Date();
		return SleepService.AllSleepinessData.filter(d => SleepService.isSameDay(d.loggedAt, now));
	}

	nightsWithin(days:number):OvernightSleepData[] {
		const cutoff = SleepService.startOfDay(new Date()).getTime() - (days - 1) * DAY_MS;
		return SleepService.AllOvernightData.filter(d => d.sleepEnd.getTime() >= cutoff);
	}

	averageMinutes(days:number):number {
		const nights = this.nightsWithin(days);
		return nights.length ? nights.reduce((sum, n) => sum + n.durationMinutes, 0) / nights.length : 0;
	}

	sleepSeries(days:number):ChartPoint[] {
		const today = SleepService.startOfDay(new Date());
		const points:ChartPoint[] = [];
		for (let i = days - 1; i >= 0; i--) {
			const day = new Date(today.getTime() - i * DAY_MS);
			const minutes = SleepService.AllOvernightData
				.filter(d => SleepService.isSameDay(d.sleepEnd, day))
				.reduce((sum, d) => sum + d.durationMinutes, 0);
			points.push({
				label: days <= 7
					? day.toLocaleDateString('en-US', { weekday: 'narrow' })
					: (day.getDate() % 5 === 0 || i === 0 ? String(day.getDate()) : ''),
				value: minutes / 60,
				highlight: i === 0,
				display: minutes ? OvernightSleepData.formatMinutes(minutes) : '',
			});
		}
		return points;
	}

	sleepinessByPeriod():ChartPoint[] {
		const periods = [
			{ label: 'Morning', from: 5, to: 12 },
			{ label: 'Midday', from: 12, to: 15 },
			{ label: 'Afternoon', from: 15, to: 18 },
			{ label: 'Evening', from: 18, to: 22 },
			{ label: 'Night', from: 22, to: 29 }, // 22:00 - 05:00 (hours past midnight + 24)
		];
		return periods.map(p => {
			const values = SleepService.AllSleepinessData
				.filter(d => {
					let h = d.loggedAt.getHours();
					if (h < 5) { h += 24; }
					return h >= p.from && h < p.to;
				})
				.map(d => d.loggedValue);
			const avg = values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
			return { label: p.label, value: avg, display: avg ? avg.toFixed(1) : '–' };
		});
	}

	averageBedtime(days:number):Date | null {
		return SleepService.averageTimeOfDay(this.nightsWithin(days).map(n => n.sleepStart));
	}

	averageWakeTime(days:number):Date | null {
		return SleepService.averageTimeOfDay(this.nightsWithin(days).map(n => n.sleepEnd));
	}

	bedtimeVariationMinutes(days:number):number | null {
		const nights = this.nightsWithin(days);
		if (nights.length < 2) {
			return null;
		}
		const fromNoon = nights.map(n => ((n.sleepStart.getHours() * 60 + n.sleepStart.getMinutes()) - 720 + 1440) % 1440);
		const mean = fromNoon.reduce((a, b) => a + b, 0) / fromNoon.length;
		return Math.round(fromNoon.reduce((sum, v) => sum + Math.abs(v - mean), 0) / fromNoon.length);
	}

	sleepinessByNightLength():{ rested:number | null, short:number | null } {
		const goalMinutes = this.settings.sleepGoalHours * 60;
		const rested:number[] = [];
		const short:number[] = [];
		for (const s of SleepService.AllSleepinessData) {
			const night = SleepService.AllOvernightData.find(n => SleepService.isSameDay(n.sleepEnd, s.loggedAt) && n.sleepEnd <= s.loggedAt);
			if (night) {
				(night.durationMinutes >= goalMinutes - 30 ? rested : short).push(s.loggedValue);
			}
		}
		const avg = (values:number[]) => values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
		return { rested: avg(rested), short: avg(short) };
	}

	get streak():number {
		const loggedDays = new Set(SleepService.AllSleepData.map(d => SleepService.startOfDay(d.sortTime).getTime()));
		let day = SleepService.startOfDay(new Date()).getTime();
		if (!loggedDays.has(day)) {
			day -= DAY_MS; // today isn't over yet, so a streak through yesterday still counts
		}
		let count = 0;
		while (loggedDays.has(day)) {
			count++;
			day -= DAY_MS;
		}
		return count;
	}

	static startOfDay(date:Date):Date {
		const d = new Date(date);
		d.setHours(0, 0, 0, 0);
		return d;
	}

	static isSameDay(a:Date, b:Date):boolean {
		return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
	}

	// Measured from noon so times around midnight (11pm, 1am) average correctly.
	static averageTimeOfDay(dates:Date[]):Date | null {
		if (!dates.length) {
			return null;
		}
		const fromNoon = dates.map(d => ((d.getHours() * 60 + d.getMinutes()) - 720 + 1440) % 1440);
		const avg = fromNoon.reduce((a, b) => a + b, 0) / fromNoon.length;
		const minutes = (Math.round(avg) + 720) % 1440;
		const result = new Date();
		result.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
		return result;
	}

	private addDefaultData():SleepData[] {
		const added:SleepData[] = [];
		// [days ago the night started, bed hour, bed minute, hours slept, quality]
		const nights:[number, number, number, number, number][] = [
			[7, 23, 40, 7.2, 3], [6, 0, 25, 6.4, 2], [5, 23, 5, 7.9, 4],
			[4, 1, 3, 8, 3], [3, 23, 11, 9, 5], [2, 23, 50, 6.8, 3],
		];
		for (const [daysAgo, h, m, hours, quality] of nights) {
			const goToBed = new Date();
			goToBed.setDate(goToBed.getDate() - daysAgo + (h < 12 ? 1 : 0)); // after-midnight bedtimes belong to the next day
			goToBed.setHours(h, m, 0, 0);
			const wakeUp = new Date(goToBed.getTime() + hours * 60 * 60 * 1000);
			const overlaps = SleepService.AllOvernightData.some(n => n.sleepStart < wakeUp && n.sleepEnd > goToBed);
			if (!overlaps) {
				const night = new OvernightSleepData(goToBed, wakeUp, quality);
				SleepService.AllOvernightData.push(night);
				added.push(night);
			}
		}
		// [days ago, hour, minute, value, tags]
		const sleepiness:[number, number, number, number, string[]][] = [
			[5, 8, 10, 5, ['Just woke up']], [5, 9, 0, 3, ['After coffee']], [5, 15, 20, 6, ['At work']],
			[4, 14, 38, 4, []], [3, 10, 30, 2, []], [3, 22, 15, 5, []],
			[2, 8, 45, 2, ['Just woke up']], [2, 13, 30, 4, ['After a meal']], [1, 11, 0, 4, ['After exercise']],
			[1, 16, 10, 5, ['Studying']],
		];
		for (const [daysAgo, h, m, value, tags] of sleepiness) {
			const at = new Date();
			at.setDate(at.getDate() - daysAgo);
			at.setHours(h, m, 0, 0);
			const entry = new StanfordSleepinessData(value, at, tags);
			SleepService.AllSleepinessData.push(entry);
			added.push(entry);
		}
		this.rebuildCombined();
		return added;
	}
}
