import type { PageServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';
import { BACKEND_URL } from '$lib/server/config';

export const load: PageServerLoad = async ({ fetch, cookies }) => {
	const token = cookies.get('token');

	if (token) {
		await fetch(`${BACKEND_URL}/auth/logout`, {
			method: 'POST',
			headers: { Authorization: `Bearer ${token}` }
		}).catch((err: unknown) => console.error(`[logout] POST ${BACKEND_URL}/auth/logout failed:`, err));

		cookies.delete('token', { path: '/' });
	}

	redirect(303, '/login');
};
