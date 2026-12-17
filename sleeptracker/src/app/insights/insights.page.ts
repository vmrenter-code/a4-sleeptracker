import { Component, OnDestroy } from '@angular/core';
import {
	IonHeader, IonToolbar, IonTitle, IonContent, IonSegment, IonSegmentButton, IonLabel, IonCard, IonCardHeader,
	IonCardSubtitle, IonCardTitle, IonCardContent, IonList, IonItem, IonRange, IonIcon, IonNote, IonButton,
	AlertController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { bulb, trashOutline, sparklesOutline, lockClosedOutline, flag, analyticsOutline } from 'ionicons/icons';
import { Subscription } from 'rxjs';
import { ChartPoint, SleepService } from '../services/sleep.service';
import { LogActionsService } from '../services/log-actions.service';
import { OvernightSleepData } from '../data/overnight-sleep-data';
import { BarChartComponent } from '../components/bar-chart/bar-chart.component';
import { formatTime } from '../utils/date-utils';

@Component({
	selector: 'app-insights',
	templateUrl: './insights.page.html',
	styleUrls: ['./insights.page.scss'],
	imports: [
		IonHeader, IonToolbar, IonTitle, IonContent, IonSegment, IonSegmentButton, IonLabel, IonCard, IonCardHeader,
		IonCardSubtitle, IonCardTitle, IonCardContent, IonList, IonItem, IonRange, IonIcon, IonNote, IonButton,
		BarChartComponent,
	],
})
export class InsightsPage implements OnDestroy {
	range:7 | 30 = 7;
	sleepPoints:ChartPoint[] = [];
	sleepinessPoints:ChartPoint[] = [];
	goalHours = 8;
	private sub:Subscription;

	constructor(public sleepService:SleepService, public actions:LogActionsService, private alertCtrl:AlertController) {
		addIcons({ bulb, trashOutline, sparklesOutline, lockClosedOutline, flag, analyticsOutline });
		this.sub = this.sleepService.changes$.subscribe(() => this.refresh());
	}

	ngOnDestroy() {
		this.sub.unsubscribe();
	}

	private refresh() {
		this.goalHours = this.sleepService.settings.sleepGoalHours;
		this.sleepPoints = this.sleepService.sleepSeries(this.range);
		this.sleepinessPoints = this.sleepService.sleepinessByPeriod().map(p => ({
			...p,
			color: p.value ? `var(--sss-${Math.round(p.value)})` : undefined,
		}));
	}

	onRangeChange(value:unknown) {
		this.range = Number(value) === 30 ? 30 : 7;
		this.refresh();
	}

	get nightsLogged():number {
		return this.sleepService.nightsWithin(this.range).length;
	}

	get averageText():string {
		const avg = this.sleepService.averageMinutes(this.range);
		return avg ? OvernightSleepData.formatMinutes(avg) : '–';
	}

	get goalDelta():string {
		const avg = this.sleepService.averageMinutes(this.range);
		if (!avg) {
			return 'No nights logged in this period';
		}
		const diff = Math.round(avg - this.goalHours * 60);
		if (Math.abs(diff) < 5) {
			return 'Right on your goal';
		}
		return `${OvernightSleepData.formatMinutes(Math.abs(diff))} ${diff > 0 ? 'over' : 'under'} your ${this.goalHours}h goal`;
	}

	get goalMet():boolean {
		return this.sleepService.averageMinutes(this.range) >= this.goalHours * 60 - 5;
	}

	get chartMax():number {
		return Math.max(10, this.goalHours + 2, ...this.sleepPoints.map(p => Math.ceil(p.value)));
	}

	get avgBedtime():string { return formatTime(this.sleepService.averageBedtime(this.range)); }
	get avgWake():string { return formatTime(this.sleepService.averageWakeTime(this.range)); }

	get consistency():string {
		const v = this.sleepService.bedtimeVariationMinutes(this.range);
		return v === null ? '–' : `±${OvernightSleepData.formatMinutes(v)}`;
	}

	get takeaways():string[] {
		const tips:string[] = [];
		const periods = this.sleepinessPoints.filter(p => p.value);
		if (periods.length) {
			const sleepiest = periods.reduce((a, b) => (b.value > a.value ? b : a));
			tips.push(`You tend to feel sleepiest in the ${sleepiest.label.toLowerCase()} (avg ${sleepiest.value.toFixed(1)} of 7).`);
		}
		const { rested, short } = this.sleepService.sleepinessByNightLength();
		if (rested !== null && short !== null && Math.abs(rested - short) >= 0.3) {
			tips.push(rested < short
				? `After nights near your goal you feel more alert (${rested.toFixed(1)} vs ${short.toFixed(1)} after short nights).`
				: `Interesting: you feel sleepier after longer nights (${rested.toFixed(1)} vs ${short.toFixed(1)}).`);
		}
		const variation = this.sleepService.bedtimeVariationMinutes(this.range);
		if (variation !== null && variation > 45) {
			tips.push(`Your bedtime shifts by about ${OvernightSleepData.formatMinutes(variation)}. A steadier schedule can help you feel more rested.`);
		}
		if (!tips.length) {
			tips.push('Keep logging. Insights appear once you have a few nights and check-ins.');
		}
		return tips;
	}

	onGoalChange(value:unknown) {
		const hours = Number(value);
		if (hours >= 5 && hours <= 11) {
			this.sleepService.saveSettings({ sleepGoalHours: hours });
		}
	}

	formatGoal = (value:number) => `${value}h`;

	loadSample() {
		this.actions.addSampleData();
	}

	async clearAll() {
		const alert = await this.alertCtrl.create({
			header: 'Delete all data?',
			message: 'Every night and sleepiness log on this device will be permanently removed.',
			buttons: [
				{ text: 'Cancel', role: 'cancel' },
				{ text: 'Delete All', role: 'destructive', handler: () => { this.sleepService.clearAll(); } },
			],
		});
		await alert.present();
	}
}
