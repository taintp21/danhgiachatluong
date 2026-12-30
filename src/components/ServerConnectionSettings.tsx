import { CheckCircle2, CircleAlert, Network, RefreshCw, Save } from "lucide-react";
import { useMemo, useState } from "react";
import { getApiBase, IS_TAURI, setApiBase, testApiConnection } from "../utils/apiClient";

function getInitialAddress(): { host: string; port: string; protocol: string } {
	const current = getApiBase();
	try {
		const url = current ? new URL(current) : null;
		return {
			host: url?.hostname ?? "",
			port: url?.port || "3001",
			protocol: url?.protocol === "https:" ? "https:" : "http:",
		};
	} catch {
		return { host: IS_TAURI ? "127.0.0.1" : "", port: "3001", protocol: "http:" };
	}
}

export function ServerConnectionSettings() {
	const initial = useMemo(getInitialAddress, []);
	const [expanded, setExpanded] = useState(false);
	const [host, setHost] = useState(initial.host);
	const [port, setPort] = useState(initial.port);
	const [protocol, setProtocol] = useState(initial.protocol);
	const [testing, setTesting] = useState(false);
	const [testedAddress, setTestedAddress] = useState("");
	const [message, setMessage] = useState("");
	const [connected, setConnected] = useState(false);

	const address = useMemo(() => {
		const cleanHost = host.trim().replace(/^https?:\\/\\//i, "").replace(/\\/$/, "");
		const numericPort = Number(port);
		if (!cleanHost || !Number.isInteger(numericPort) || numericPort < 1 || numericPort > 65535) return "";
		try {
			const url = new URL(`${protocol}//${cleanHost}:${numericPort}`);
			if (url.username || url.password || url.pathname !== "/" || url.search || url.hash) return "";
			return url.origin;
		} catch {
			return "";
		}
	}, [host, port, protocol]);

	const hasValidAddress = Boolean(address);
	const canSave = connected && testedAddress === address;

	const checkConnection = async () => {
		if (!address) {
			setConnected(false);
			setTestedAddress("");
			setMessage("Vui lòng nhập địa chỉ IP/tên máy chủ và cổng hợp lệ.");
			return;
		}
		setTesting(true);
		setConnected(false);
		setTestedAddress("");
		setMessage("Đang kiểm tra máy chủ…");
		const ok = await testApiConnection(address);
		setTesting(false);
		setConnected(ok);
		setTestedAddress(ok ? address : "");
		setMessage(ok
			? "Đã kết nối được máy chủ API. Bạn có thể lưu cấu hình."
			: "Không kết nối được. Hãy kiểm tra IP, cổng, trạng thái máy chủ và kết nối mạng LAN.");
	};

	const saveConnection = () => {
		if (!canSave) return;
		setApiBase(address);
		setMessage("Đã lưu địa chỉ máy chủ trên thiết bị này. Đang tải lại ứng dụng…");
		window.location.reload();
	};

	return (
		<section className="rounded-xl border border-outline-variant bg-surface-container-lowest overflow-hidden">
			<button
				type="button"
				onClick={() => setExpanded((value) => !value)}
				aria-expanded={expanded}
				className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-surface-container-low/60 transition-colors"
			>
				<span className="flex items-center gap-2.5 min-w-0">
					<span className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
						<Network className="w-4 h-4" />
					</span>
					<span className="min-w-0">
						<span className="block text-[13px] font-semibold text-on-surface">Kết nối máy chủ LAN</span>
						<span className="block text-[11.5px] text-on-surface-variant">Cấu hình địa chỉ IP và cổng API</span>
					</span>
				</span>
				<span className="text-[12px] font-medium text-primary shrink-0">{expanded ? "Thu gọn" : "Cấu hình"}</span>
			</button>

			{expanded && (
				<div className="border-t border-outline-variant p-4 space-y-3">
					<div className="grid grid-cols-[minmax(0,1fr)_104px] gap-2">
						<label className="block min-w-0">
							<span className="block mb-1 text-[11.5px] font-medium text-on-surface-variant">Địa chỉ IP / tên máy chủ</span>
							<input
								value={host}
								onChange={(event) => { setHost(event.target.value); setConnected(false); setTestedAddress(""); }}
								placeholder="Ví dụ: 192.168.1.10"
								autoComplete="url"
								className="w-full min-w-0 rounded-lg border border-outline-variant bg-surface px-3 py-2 text-[13px] text-on-surface outline-none focus:border-primary"
							/>
						</label>
						<label className="block">
							<span className="block mb-1 text-[11.5px] font-medium text-on-surface-variant">Cổng</span>
							<input
								type="number"
								min="1"
								max="65535"
								step="1"
								value={port}
								onChange={(event) => { setPort(event.target.value); setConnected(false); setTestedAddress(""); }}
								placeholder="3001"
								className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-[13px] text-on-surface outline-none focus:border-primary"
							/>
						</label>
					</div>
					<label className="block">
						<span className="block mb-1 text-[11.5px] font-medium text-on-surface-variant">Giao thức</span>
						<select
							value={protocol}
							onChange={(event) => { setProtocol(event.target.value); setConnected(false); setTestedAddress(""); }}
							className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-[13px] text-on-surface outline-none focus:border-primary"
						>
							<option value="http:">HTTP (mạng LAN nội bộ)</option>
							<option value="https:">HTTPS</option>
						</select>
					</label>
					<p className="text-[11.5px] text-on-surface-variant">Ví dụ: 192.168.1.10, cổng 3001. Cấu hình chỉ được lưu trên thiết bị đang sử dụng.</p>
					{address && <p className="text-[11.5px] font-mono text-on-surface-variant break-all">{address}</p>}
					<div className="flex flex-wrap gap-2">
						<button
							type="button"
							onClick={() => void checkConnection()}
							disabled={!hasValidAddress || testing}
							className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-outline-variant px-3 py-2 text-[12px] font-semibold text-on-surface hover:bg-surface-container-low disabled:opacity-40"
						>
							{testing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Network className="w-3.5 h-3.5" />}
							{testing ? "Đang kiểm tra…" : "Kiểm tra kết nối"}
						</button>
						<button
							type="button"
							onClick={saveConnection}
							disabled={!canSave || testing}
							className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-[12px] font-semibold text-on-primary hover:opacity-90 disabled:opacity-40"
						>
							<Save className="w-3.5 h-3.5" /> Lưu và kết nối
						</button>
						<button
							type="button"
							onClick={() => { setApiBase(null); window.location.reload(); }}
							className="rounded-lg px-3 py-2 text-[12px] font-medium text-on-surface-variant hover:bg-surface-container-low"
						>
							Dùng máy chủ mặc định
						</button>
					</div>
					{message && (
						<p role="status" className={`flex items-start gap-1.5 text-[11.5px] ${connected ? "text-emerald-700 dark:text-emerald-400" : "text-on-surface-variant"}`}>
							{connected ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" /> : <CircleAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />}
							<span>{message}</span>
						</p>
					)}
				</div>
			)}
		</section>
	);
}
