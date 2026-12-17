export function toLocalIso(date:Date):string {
	const pad = (n:number) => n.toString().padStart(2, '0');
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:00`;
}

export function formatTime(date:Date | null | undefined):string {
	return date ? date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '–';
}

export function relativeDayLabel(date:Date):string {
	const today = new Date();
	today.setHours(0, 0, 0, 0);
	const day = new Date(date);
	day.setHours(0, 0, 0, 0);
	const diffDays = Math.round((today.getTime() - day.getTime()) / 86400000);
	if (diffDays === 0) { return 'Today'; }
	if (diffDays === 1) { return 'Yesterday'; }
	return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

export function formatElapsed(ms:number):string {
	const totalSeconds = Math.max(0, Math.floor(ms / 1000));
	const h = Math.floor(totalSeconds / 3600);
	const m = Math.floor((totalSeconds % 3600) / 60);
	const s = totalSeconds % 60;
	return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}
