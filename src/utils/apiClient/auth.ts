import type { SystemUser } from "../../types/emulation";
import { normalizeUsername } from "../textFormat";
import type { BackendStatePayload } from "./core";
import { apiFetch, setAuthToken } from "./core";

export async function fetchPublicOrgUnits(): Promise<string[]> {
	const res = await apiFetch<{ ok: boolean; orgUnits: string[] }>(
		"/api/public/org-units",
	);
	return res.orgUnits;
}

export interface PublicOrgUnit {
	name: string;
	parentName: string | null;
}

export async function fetchPublicOrgUnitHierarchy(): Promise<PublicOrgUnit[]> {
	const res = await apiFetch<{
		ok: boolean;
		orgUnits: string[];
		hierarchy?: PublicOrgUnit[];
	}>("/api/public/org-units");
	return (
		res.hierarchy ?? res.orgUnits.map((name) => ({ name, parentName: null }))
	);
}

export async function apiLogin(
	username: string,
	password: string,
	unit?: string,
): Promise<{ token: string; user: SystemUser }> {
	const res = await apiFetch<{ ok: boolean; token: string; user: SystemUser }>(
		"/api/auth/login",
		{
			method: "POST",
			body: JSON.stringify({
				username: normalizeUsername(username),
				password,
				unit,
			}),
		},
	);
	setAuthToken(res.token);
	return { token: res.token, user: res.user };
}

export async function apiCheckSession(): Promise<void> {
	await apiFetch<{ ok: boolean; user: SystemUser }>("/api/auth/me");
}

export async function fetchBootstrapState(): Promise<BackendStatePayload> {
	const res = await apiFetch<{ ok: boolean; data: BackendStatePayload }>(
		"/api/bootstrap",
	);
	return res.data;
}

export interface LoginSettings {
	background: string;
}

export async function fetchPublicLoginSettings(): Promise<LoginSettings> {
	const res = await apiFetch<{ ok: boolean; background: string }>(
		"/api/public/login-settings",
	);
	return { background: res.background };
}

export async function apiSaveLoginSettings(
	settings: LoginSettings,
): Promise<LoginSettings> {
	const res = await apiFetch<{ ok: boolean; background: string }>(
		"/api/login-settings",
		{
			method: "PUT",
			body: JSON.stringify(settings),
		},
	);
	return { background: res.background };
}
