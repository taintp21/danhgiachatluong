import type {
	CriterionItem,
	SystemLogEntry,
	SystemUser,
	ThresholdAuditEntry,
	ThresholdConfig,
} from "../../types/emulation";
import { apiFetch } from "./core";

export async function apiCreateCriterion(
	criterion: CriterionItem,
	systemLog?: SystemLogEntry,
): Promise<void> {
	const res = await apiFetch<{ ok: boolean; version: number }>(
		"/api/criteria",
		{
			method: "POST",
			body: JSON.stringify({
				criterion,
				systemLog,
				expectedVersion: criterion.version ?? 0,
			}),
		},
	);
	criterion.version = res.version;
}

export async function apiUpdateCriterion(
	criterion: CriterionItem,
	systemLog?: SystemLogEntry,
): Promise<void> {
	const res = await apiFetch<{ ok: boolean; version: number }>(
		`/api/criteria/${encodeURIComponent(criterion.id)}`,
		{
			method: "PUT",
			body: JSON.stringify({
				criterion,
				systemLog,
				expectedVersion: criterion.version ?? 0,
			}),
		},
	);
	criterion.version = res.version;
}

export async function apiDeleteCriterion(
	id: string,
	systemLog?: SystemLogEntry,
): Promise<void> {
	await apiFetch<{ ok: boolean }>(`/api/criteria/${encodeURIComponent(id)}`, {
		method: "DELETE",
		body: JSON.stringify({ systemLog }),
	});
}

export async function apiResetCriteria(
	criteria: CriterionItem[],
	systemLog?: SystemLogEntry,
): Promise<void> {
	await apiFetch<{ ok: boolean }>("/api/criteria/reset", {
		method: "POST",
		body: JSON.stringify({ criteria, systemLog }),
	});
}

export async function apiCreateUser(
	user: SystemUser,
	systemLog?: SystemLogEntry,
): Promise<void> {
	const res = await apiFetch<{ ok: boolean; version: number }>("/api/users", {
		method: "POST",
		body: JSON.stringify({
			user,
			systemLog,
			expectedVersion: user.version ?? 0,
		}),
	});
	user.version = res.version;
}

export async function apiUpdateUser(
	user: SystemUser,
	systemLog?: SystemLogEntry,
): Promise<void> {
	const res = await apiFetch<{ ok: boolean; version: number }>(
		`/api/users/${encodeURIComponent(user.id)}`,
		{
			method: "PUT",
			body: JSON.stringify({
				user,
				systemLog,
				expectedVersion: user.version ?? 0,
			}),
		},
	);
	user.version = res.version;
}

export async function apiGetOrgUnitHierarchy(): Promise<
	Array<{ name: string; parentName: string | null }>
> {
	const res = await apiFetch<{
		ok: boolean;
		orgUnits: string[];
		hierarchy?: Array<{ name: string; parentName: string | null }>;
	}>("/api/public/org-units");
	return (
		res.hierarchy ??
		res.orgUnits?.map((name: string) => ({ name, parentName: null })) ??
		[]
	);
}

export async function apiUpdateOrgUnitOrder(
	names: string[],
): Promise<Array<{ name: string; parentName: string | null }>> {
	const res = await apiFetch<{
		ok: boolean;
		hierarchy: Array<{ name: string; parentName: string | null }>;
	}>("/api/org-units/order", {
		method: "PUT",
		body: JSON.stringify({ names }),
	});
	return res.hierarchy;
}

export async function apiGetOrgUnitDescendants(
	name: string,
): Promise<string[]> {
	const res = await apiFetch<{ ok: boolean; units: string[] }>(
		`/api/org-units/${encodeURIComponent(name)}/descendants`,
	);
	return res.units;
}

export async function apiCreateOrgUnit(
	name: string,
	systemLog?: SystemLogEntry,
	parentName: string | null = null,
): Promise<void> {
	await apiFetch<{ ok: boolean }>("/api/org-units", {
		method: "POST",
		body: JSON.stringify({ name, parentName, systemLog }),
	});
}

export async function apiRenameOrgUnit(
	prevName: string,
	nextName: string,
	systemLog?: SystemLogEntry,
	parentName: string | null = null,
): Promise<void> {
	await apiFetch<{ ok: boolean }>("/api/org-units", {
		method: "PUT",
		body: JSON.stringify({ prevName, nextName, parentName, systemLog }),
	});
}

export async function apiDeleteOrgUnit(
	name: string,
	systemLog?: SystemLogEntry,
): Promise<void> {
	await apiFetch<{ ok: boolean }>(
		`/api/org-units/${encodeURIComponent(name)}`,
		{
			method: "DELETE",
			body: JSON.stringify({ systemLog }),
		},
	);
}

export async function apiUpdateThresholds(
	thresholds: ThresholdConfig,
	audit?: ThresholdAuditEntry,
	systemLog?: SystemLogEntry,
): Promise<void> {
	await apiFetch<{ ok: boolean }>("/api/thresholds", {
		method: "PUT",
		body: JSON.stringify({ thresholds, audit, systemLog }),
	});
}
