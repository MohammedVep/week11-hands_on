import type { Handle } from '@sveltejs/kit';
import { redirect } from '@sveltejs/kit';
import { BACKEND_URL } from '$lib/server/config';

export const handle: Handle = async ({ event, resolve }) => {
	const token = event.cookies.get('token');

	if (token) {
		try {
			const response = await event.fetch(`${BACKEND_URL}/auth/me`, {
				headers: { Authorization: `Bearer ${token}` }
			});

			if (response.ok) {
				const user = await response.json();
				event.locals.user = {
					id: user.id,
					email: user.email,
					username: user.username,
					role: user.role,
					mustChangePassword: user.mustChangePassword
				};
			} else {
				event.locals.user = null;
				event.cookies.delete('token', { path: '/' });
			}
		} catch (err) {
			console.error(`[hooks] GET ${BACKEND_URL}/auth/me failed:`, err);
			event.locals.user = null;
		}
	} else {
		event.locals.user = null;
	}

	if (event.locals.user?.mustChangePassword && event.url.pathname !== '/change-password') {
		redirect(303, '/change-password');
	}

	return resolve(event);
};
