import type { Actions, PageServerLoad } from './$types';
import { redirect, fail } from '@sveltejs/kit';
import { BACKEND_URL } from '$lib/server/config';

export const load: PageServerLoad = async ({ url, locals }) => {
	if (locals.user) {
		redirect(303, '/');
	}
	return { registered: url.searchParams.get('registered') === 'true' };
};

export const actions: Actions = {
	default: async ({ request, fetch, cookies }) => {
		const formData = await request.formData();

		const email = formData.get('email') as string;
		const password = formData.get('password') as string;

		if (!email || !password) {
			return fail(400, { error: 'Email and password are required.' });
		}

		let response: Response;
		try {
			response = await fetch(`${BACKEND_URL}/auth/login`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ email, password })
			});
		} catch (err) {
			console.error(`[login] POST ${BACKEND_URL}/auth/login failed:`, err);
			return fail(503, { error: 'The server is unavailable. Please try again later.' });
		}

		if (!response.ok) {
			const data = await response.json();
			return fail(response.status, { error: data.error ?? 'Login failed.' });
		}

		const { token } = await response.json();
		cookies.set('token', token, {
			path: '/',
			httpOnly: true,
			sameSite: 'strict',
			maxAge: 60 * 60 * 24 * 7 // 7 days
		});

		redirect(303, '/');
	}
};
