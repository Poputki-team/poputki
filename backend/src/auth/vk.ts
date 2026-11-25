import { env } from '../env.js';

const AUTHORIZE_URL = 'https://id.vk.ru/authorize';
const TOKEN_URL = 'https://id.vk.ru/oauth2/auth';
const USER_INFO_URL = 'https://id.vk.ru/oauth2/user_info';

export type VkTokens = {
	access_token: string;
	refresh_token?: string;
	id_token?: string;
	token_type?: string;
	expires_in?: number;
	user_id: number | string;
	state?: string;
	scope?: string;
};

export type VkUserInfo = {
	user_id: string;
	first_name?: string;
	last_name?: string;
	avatar?: string;
	email?: string;
};

export class VkAuthError extends Error {
	constructor(
		message: string,
		public readonly code?: string,
		public readonly status?: number,
	) {
		super(message);
		this.name = 'VkAuthError';
	}
}

export function buildAuthorizeUrl(params: { state: string; codeChallenge: string }): string {
	const url = new URL(AUTHORIZE_URL);
	url.searchParams.set('response_type', 'code');
	url.searchParams.set('client_id', env.VK_CLIENT_ID);
	url.searchParams.set('redirect_uri', env.VK_REDIRECT_URI);
	url.searchParams.set('state', params.state);
	url.searchParams.set('code_challenge', params.codeChallenge);
	url.searchParams.set('code_challenge_method', 'S256');
	// vkid.personal_info приходит по умолчанию: имя, фамилия, пол, фото, д.р.
	// email нужно отдельно включить в настройках приложения VK ID.
	url.searchParams.set('scope', 'email');
	return url.toString();
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
	try {
		return (await response.json()) as Record<string, unknown>;
	} catch {
		return {};
	}
}

/** Меняет authorization_code на токены. code_verifier обязателен (PKCE). */
export async function exchangeCode(params: {
	code: string;
	codeVerifier: string;
	deviceId: string;
	state: string;
}): Promise<VkTokens> {
	const body = new URLSearchParams({
		grant_type: 'authorization_code',
		code: params.code,
		code_verifier: params.codeVerifier,
		redirect_uri: env.VK_REDIRECT_URI,
		client_id: env.VK_CLIENT_ID,
		device_id: params.deviceId,
		state: params.state,
	});

	if (env.VK_SERVICE_TOKEN) {
		body.set('service_token', env.VK_SERVICE_TOKEN);
	}

	const response = await fetch(TOKEN_URL, {
		method: 'POST',
		headers: { 'content-type': 'application/x-www-form-urlencoded' },
		body,
	});
	const data = await readJson(response);

	if (!response.ok || typeof data.access_token !== 'string') {
		throw new VkAuthError(
			typeof data.error_description === 'string' ? data.error_description : 'VK token exchange failed',
			typeof data.error === 'string' ? data.error : undefined,
			response.status,
		);
	}

	return data as unknown as VkTokens;
}

/** Возвращает профиль пользователя по access_token. */
export async function fetchUserInfo(accessToken: string): Promise<VkUserInfo> {
	const body = new URLSearchParams({
		client_id: env.VK_CLIENT_ID,
		access_token: accessToken,
	});

	const response = await fetch(USER_INFO_URL, {
		method: 'POST',
		headers: { 'content-type': 'application/x-www-form-urlencoded' },
		body,
	});
	const data = await readJson(response);
	const user = data.user as Record<string, unknown> | undefined;

	if (!response.ok || !user || user.user_id === undefined) {
		throw new VkAuthError(
			typeof data.error_description === 'string' ? data.error_description : 'VK user_info failed',
			typeof data.error === 'string' ? data.error : undefined,
			response.status,
		);
	}

	return {
		user_id: String(user.user_id),
		first_name: typeof user.first_name === 'string' ? user.first_name : undefined,
		last_name: typeof user.last_name === 'string' ? user.last_name : undefined,
		avatar: typeof user.avatar === 'string' ? user.avatar : undefined,
		email: typeof user.email === 'string' ? user.email : undefined,
	};
}
