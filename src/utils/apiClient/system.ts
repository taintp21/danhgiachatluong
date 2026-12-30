import type { DemoScoreBatch, SystemLogEntry } from "../../types/emulation";
import { apiFetch } from "./core";

export async function apiMarkNotificationsRead(): Promise<void> {
	await apiFetch<{ ok: boolean }>("/api/notifications/read-all", {
		method: "POST",
	});
}

export async function apiAppendSystemLog(
	systemLog: SystemLogEntry,
): Promise<void> {
	await apiFetch<{ ok: boolean }>("/api/system-logs", {
		method: "POST",
		body: JSON.stringify({ systemLog }),
	});
}

export async function apiGetDemoScoreBatches(): Promise<DemoScoreBatch[]> {
	const res = await apiFetch<{ ok: boolean; batches: DemoScoreBatch[] }>(
		"/api/demo-score-batches",
	);
	return res.batches;
}

export async function apiCreateDemoScoreBatch(): Promise<DemoScoreBatch> {
	const res = await apiFetch<{ ok: boolean; batch: DemoScoreBatch }>(
		"/api/demo-score-batches",
		{
			method: "POST",
			body: JSON.stringify({}),
		},
	);
	return res.batch;
}

export async function apiDeleteDemoScoreBatch(id: string): Promise<void> {
	await apiFetch<{ ok: boolean }>(
		`/api/demo-score-batches/${encodeURIComponent(id)}`,
		{
			method: "DELETE",
			body: JSON.stringify({}),
		},
	);
}

export async function apiDeleteAllDemoScoreBatches(): Promise<number> {
	const res = await apiFetch<{ ok: boolean; deletedBatches: number }>(
		"/api/demo-score-batches",
		{
			method: "DELETE",
			body: JSON.stringify({}),
		},
	);
	return res.deletedBatches;
}
