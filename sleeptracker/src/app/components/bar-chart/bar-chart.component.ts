import { Component, Input } from '@angular/core';
import { ChartPoint } from '../../services/sleep.service';

@Component({
	selector: 'app-bar-chart',
	template: `
		<div class="chart" [style.height.px]="height" role="img" [attr.aria-label]="ariaLabel">
			@if (goal && max) {
				<div class="goal" [style.bottom.%]="pct(goal)">
					<span>{{ goalLabel }}</span>
				</div>
			}
			@for (p of points; track $index) {
				<div class="col">
					<div class="bar-area">
						@if (showValues && p.display) {
							<span class="value" [style.bottom.%]="pct(p.value)">{{ p.display }}</span>
						}
						<div class="bar" [class.highlight]="p.highlight" [class.empty]="!p.value"
							[style.height.%]="p.value ? pct(p.value) : 2"
							[style.background]="p.color || null"></div>
					</div>
					<div class="label" [class.highlight]="p.highlight">{{ p.label }}</div>
				</div>
			}
		</div>
	`,
	styles: [`
		.chart { position: relative; display: flex; align-items: stretch; gap: 6px; padding-top: 18px; }
		.col { flex: 1; display: flex; flex-direction: column; min-width: 0; }
		.bar-area { position: relative; flex: 1; display: flex; align-items: flex-end; justify-content: center; }
		.bar {
			width: 100%; max-width: 34px; border-radius: 8px 8px 4px 4px;
			background: linear-gradient(180deg, var(--ion-color-primary-tint), rgba(var(--ion-color-primary-rgb), 0.55));
			transition: height 0.5s cubic-bezier(.2,.8,.2,1);
		}
		.bar.highlight { background: linear-gradient(180deg, var(--ion-color-secondary-tint), var(--ion-color-secondary-shade)); }
		.bar.empty { background: rgba(236, 235, 255, 0.08); }
		.value {
			position: absolute; transform: translateY(-4px); font-size: 10px; white-space: nowrap;
			color: var(--app-muted); font-variant-numeric: tabular-nums;
		}
		.label { text-align: center; font-size: 11px; color: var(--app-muted); margin-top: 6px; height: 14px; white-space: nowrap; }
		.label.highlight { color: var(--ion-color-secondary); font-weight: 700; }
		.goal {
			position: absolute; left: 0; right: 0; border-top: 1.5px dashed rgba(245, 185, 113, 0.6);
			margin-bottom: 20px; pointer-events: none; z-index: 1;
		}
		.goal span {
			position: absolute; right: 0; top: -16px; font-size: 10px; color: var(--ion-color-secondary);
		}
	`],
})
export class BarChartComponent {
	@Input() points:ChartPoint[] = [];
	@Input() max = 10;
	@Input() goal?:number;
	@Input() goalLabel = '';
	@Input() height = 160;
	@Input() showValues = true;
	@Input() ariaLabel = 'Bar chart';

	pct(value:number):number {
		return Math.min(100, Math.max(0, (value / this.max) * 100));
	}
}
