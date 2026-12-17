import { Injectable } from '@angular/core';
import { ActionSheetController, AlertController, ModalController, ToastController } from '@ionic/angular/standalone';
import { SleepData } from '../data/sleep-data';
import { OvernightSleepData } from '../data/overnight-sleep-data';
import { StanfordSleepinessData } from '../data/stanford-sleepiness-data';
import { LogSleepModalComponent, ModalState, SleepModalMode } from '../components/log-sleep-modal/log-sleep-modal.component';
import { LogSleepinessModalComponent } from '../components/log-sleepiness-modal/log-sleepiness-modal.component';
import { SleepService } from './sleep.service';

@Injectable({
	providedIn: 'root'
})
export class LogActionsService {
	private currentToast?:HTMLIonToastElement;

	constructor(
		private sleepService:SleepService,
		private modalCtrl:ModalController,
		private toastCtrl:ToastController,
		private alertCtrl:AlertController,
		private actionSheetCtrl:ActionSheetController,
	) {}

	async openSleepForm(entry?:OvernightSleepData, mode:SleepModalMode = entry ? 'edit' : 'new') {
		const state:ModalState = { dirty: false };
		const modal = await this.modalCtrl.create({
			component: LogSleepModalComponent,
			componentProps: { entry, mode, state, timerStart: this.sleepService.activeSleepStart },
			cssClass: 'sheet-modal',
			breakpoints: [0, 1],
			initialBreakpoint: 1,
			canDismiss: (_data, role) => this.confirmDiscard(state, role),
		});
		await modal.present();
		const { data, role } = await modal.onWillDismiss();

		if (role === 'save' && data) {
			if (mode === 'timer') {
				const start = this.sleepService.activeSleepStart;
				await this.sleepService.cancelSleep();
				await this.sleepService.logOvernightData(data);
				this.showUndo(`Logged ${data.durationString()} of sleep`, async () => {
					await this.sleepService.delete(data.id);
					if (start) {
						await this.sleepService.startSleep(start);
					}
				});
			} else if (mode === 'edit') {
				const previous = await this.sleepService.update(data);
				this.showUndo('Night updated', async () => { if (previous) { await this.sleepService.update(previous); } });
			} else {
				await this.sleepService.logOvernightData(data);
				this.showUndo(`Logged ${data.durationString()} of sleep`, () => this.sleepService.delete(data.id));
			}
		} else if (role === 'delete' && data) {
			await this.deleteWithUndo(data);
		}
	}

	async openSleepinessForm(entry?:StanfordSleepinessData, preset?:number) {
		const state:ModalState = { dirty: !entry && !!preset };
		const modal = await this.modalCtrl.create({
			component: LogSleepinessModalComponent,
			componentProps: { entry, preset, state },
			cssClass: 'sheet-modal',
			breakpoints: [0, 1],
			initialBreakpoint: 1,
			canDismiss: (_data, role) => this.confirmDiscard(state, role),
		});
		await modal.present();
		const { data, role } = await modal.onWillDismiss();

		if (role === 'save' && data) {
			if (entry) {
				const previous = await this.sleepService.update(data);
				this.showUndo('Entry updated', async () => { if (previous) { await this.sleepService.update(previous); } });
			} else {
				await this.sleepService.logSleepinessData(data);
				this.showUndo(`Logged ${data.loggedValue} · ${data.shortLabel}`, () => this.sleepService.delete(data.id));
			}
		} else if (role === 'delete' && data) {
			await this.deleteWithUndo(data);
		}
	}

	async quickLogSleepiness(value:number) {
		const entry = new StanfordSleepinessData(value);
		await this.sleepService.logSleepinessData(entry);
		this.showUndo(`Logged ${value} · ${entry.shortLabel}`, () => this.sleepService.delete(entry.id), {
			text: 'Details',
			handler: () => this.openSleepinessForm(entry),
		});
	}

	edit(entry:SleepData) {
		if (entry instanceof OvernightSleepData) {
			return this.openSleepForm(entry);
		}
		return this.openSleepinessForm(entry as StanfordSleepinessData);
	}

	async deleteWithUndo(entry:SleepData) {
		const removed = await this.sleepService.delete(entry.id);
		if (removed) {
			this.showUndo('Entry deleted', () => this.sleepService.restore(removed));
		}
	}

	async addSampleData() {
		const added = await this.sleepService.loadSampleData();
		this.showUndo('Sample week added', () => this.sleepService.deleteMany(added.map(d => d.id)));
	}

	async chooseWhatToLog() {
		const sheet = await this.actionSheetCtrl.create({
			header: 'What would you like to log?',
			buttons: [
				{ text: 'Overnight sleep', handler: () => { this.openSleepForm(); } },
				{ text: 'Sleepiness right now', handler: () => { this.openSleepinessForm(); } },
				{ text: 'Cancel', role: 'cancel' },
			],
		});
		await sheet.present();
	}

	async showUndo(message:string, undo:() => unknown, extra?:{ text:string, handler:() => unknown }) {
		await this.currentToast?.dismiss();
		const buttons:any[] = [];
		if (extra) {
			buttons.push({ text: extra.text, handler: () => { extra.handler(); } });
		}
		buttons.push({
			text: 'Undo',
			role: 'cancel',
			handler: async () => {
				await undo();
				this.toast('Undone');
			},
		});
		this.currentToast = await this.toastCtrl.create({
			message,
			duration: 5000,
			position: 'bottom',
			positionAnchor: 'app-tab-bar',
			cssClass: 'undo-toast',
			buttons,
		});
		await this.currentToast.present();
	}

	async toast(message:string) {
		await this.currentToast?.dismiss();
		this.currentToast = await this.toastCtrl.create({
			message, duration: 1500, position: 'bottom', positionAnchor: 'app-tab-bar', cssClass: 'undo-toast',
		});
		await this.currentToast.present();
	}

	private async confirmDiscard(state:ModalState, role?:string):Promise<boolean> {
		if (role === 'save' || role === 'delete' || !state.dirty) {
			return true;
		}
		const alert = await this.alertCtrl.create({
			header: 'Discard changes?',
			message: "This entry hasn't been saved.",
			buttons: [
				{ text: 'Keep Editing', role: 'cancel' },
				{ text: 'Discard', role: 'destructive' },
			],
		});
		await alert.present();
		const { role: choice } = await alert.onDidDismiss();
		return choice === 'destructive';
	}
}
