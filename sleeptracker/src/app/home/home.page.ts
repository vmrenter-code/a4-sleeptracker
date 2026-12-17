import { Component, OnDestroy } from '@angular/core';
import {
	IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton, IonIcon, IonCard, IonCardHeader,
	IonCardSubtitle, IonCardTitle, IonCardContent, IonProgressBar, AlertController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { add, moon, sunny, bed, chevronForward, flame, time, cafe, createOutline, barChartOutline, sparklesOutline } from 'ionicons/icons';
import { Subscription } from 'rxjs';
import { SleepService, ChartPoint } from '../services/sleep.service';
import { LogActionsService } from '../services/log-actions.service';
import { OvernightSleepData, QUALITY_LABELS } from '../data/overnight-sleep-data';
import { StanfordSleepinessData } from '../data/stanford-sleepiness-data';
import { BarChartComponent } from '../components/bar-chart/bar-chart.component';
import { formatElapsed, formatTime } from '../utils/date-utils';

type HeroState = 'sleeping' | 'bedtime' | 'morning' | 'day';

@Component({
	selector: 'app-home',
	templateUrl: 'home.page.html',
	styleUrls: ['home.page.scss'],
	imports: [
		IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton, IonIcon, IonCard, IonCardHeader,
		IonCardSubtitle, IonCardTitle, IonCardContent, IonProgressBar, BarChartComponent,
	],
})
export class HomePage implements OnDestroy {
	now = new Date();
	weekSeries:ChartPoint[] = [];
	readonly levels = [1, 2, 3, 4, 5, 6, 7];
	readonly shortLabels = StanfordSleepinessData.ShortLabels;
	readonly qualityLabels = QUALITY_LABELS;
	readonly formatTime = formatTime;

	private ticker?:ReturnType<typeof setInterval>;
	private sub:Subscription;

	constructor(public sleepService:SleepService, public actions:LogActionsService, private alertCtrl:AlertController) {
		addIcons({ add, moon, sunny, bed, chevronForward, flame, time, cafe, createOutline, barChartOutline, sparklesOutline });
		this.sub = this.sleepService.changes$.subscribe(() => this.refresh());
	}

	/* Ionic doesn't allow bindings to static variables, so this getter can be used instead. */
	get allSleepData() {
		return SleepService.AllSleepData;
	}

	ionViewWillEnter() {
		this.refresh();
		this.ticker = setInterval(() => (this.now = new Date()), 1000);
	}

	ionViewWillLeave() {
		clearInterval(this.ticker);
	}

	ngOnDestroy() {
		clearInterval(this.ticker);
		this.sub.unsubscribe();
	}

	private refresh() {
		this.now = new Date();
		this.weekSeries = this.sleepService.sleepSeries(7);
	}

	get greeting():string {
		const h = this.now.getHours();
		if (h < 5) { return 'Still up?'; }
		if (h < 12) { return 'Good morning'; }
		if (h < 18) { return 'Good afternoon'; }
		return 'Good evening';
	}

	get dateText():string {
		return this.now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
	}

	get hero():HeroState {
		if (this.sleepService.activeSleepStart) {
			return 'sleeping';
		}
		const h = this.now.getHours();
		if (h >= 19 || h < 3) {
			return 'bedtime';
		}
		if (!this.sleepService.hasLoggedToday) {
			return 'morning';
		}
		return 'day';
	}

	get elapsed():string {
		const start = this.sleepService.activeSleepStart;
		return start ? formatElapsed(this.now.getTime() - start.getTime()) : '0:00:00';
	}

	get suggestedWake():string {
		const wake = new Date(this.now.getTime() + this.sleepService.settings.sleepGoalHours * 3600000);
		return formatTime(wake);
	}

	get hasNights():boolean {
		return SleepService.AllOvernightData.length > 0;
	}

	get lastNight():OvernightSleepData | undefined {
		return this.sleepService.lastNight;
	}

	get goalProgress():number {
		const last = this.lastNight;
		return last ? Math.min(1, last.durationHours / this.sleepService.settings.sleepGoalHours) : 0;
	}

	get todaysSleepiness():StanfordSleepinessData[] {
		return [...this.sleepService.todaysSleepiness].reverse();
	}

	get weekAverage():string {
		const avg = this.sleepService.averageMinutes(7);
		return avg ? OvernightSleepData.formatMinutes(avg) : '–';
	}

	get avgBedtime():string {
		return formatTime(this.sleepService.averageBedtime(7));
	}

	get chartMax():number {
		return Math.max(10, this.sleepService.settings.sleepGoalHours + 2, ...this.weekSeries.map(p => Math.ceil(p.value)));
	}

	startSleep() {
		this.sleepService.startSleep();
	}

	wakeUp() {
		this.actions.openSleepForm(undefined, 'timer');
	}

	async cancelTimer() {
		const start = this.sleepService.activeSleepStart;
		await this.sleepService.cancelSleep();
		this.actions.showUndo('Sleep timer cancelled', () => start && this.sleepService.startSleep(start));
	}
}
