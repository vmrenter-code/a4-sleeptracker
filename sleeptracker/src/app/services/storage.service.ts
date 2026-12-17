import { Injectable } from '@angular/core';
import { Preferences } from '@capacitor/preferences';

@Injectable({
	providedIn: 'root'
})
export class StorageService {
	static readonly Keys = {
		overnight: 'overnight',
		sleepiness: 'sleepiness',
		activeSleep: 'activeSleep',
		settings: 'settings',
	};

	async get<T>(key:string):Promise<T | null> {
		const { value } = await Preferences.get({ key });
		if (value === null) {
			return null;
		}
		try {
			return JSON.parse(value) as T;
		} catch {
			// Corrupt value: treat as missing rather than crashing the app on launch.
			console.warn(`Could not parse stored value for "${key}"`);
			return null;
		}
	}

	async set(key:string, value:unknown):Promise<void> {
		await Preferences.set({ key, value: JSON.stringify(value) });
	}

	async remove(key:string):Promise<void> {
		await Preferences.remove({ key });
	}
}
