import { fail, redirect, error } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { BACKEND_URL } from '$lib/server/config';

interface Review {
	id: number;
	reviewTime: string;
	reviewText: string;
	published: boolean;
	authorId: number;
}

function authHeader(cookies: import('@sveltejs/kit').Cookies): HeadersInit {
	const token = cookies.get('token');
	return token ? { Authorization: `Bearer ${token}` } : {};
}

export const load: PageServerLoad = async ({ fetch, params, locals, cookies }) => {
	if (!locals.user) {
		redirect(303, '/login');
	}

	try {
		const response = await fetch(`${BACKEND_URL}/users/${params.id}/reviews`, {
			headers: authHeader(cookies)
		});
		const reviews: Review[] = await response.json();
		return { id: params.id, reviews, user: locals.user };
	} catch (err) {
		console.error(`[reviews] GET ${BACKEND_URL}/users/${params.id}/reviews failed:`, err);
		error(503, 'The server is unavailable. Please try again later.');
	}
};

export const actions: Actions = {
	delete: async ({ request, fetch, cookies, locals }) => {
		if (!locals.user) {
			redirect(303, '/login');
		}

		const formData = await request.formData();
		const reviewId = formData.get('reviewId');

		let response: Response;
		try {
			response = await fetch(`${BACKEND_URL}/reviews/${reviewId}`, {
				method: 'DELETE',
				headers: authHeader(cookies)
			});
		} catch (err) {
			console.error(`[reviews] DELETE ${BACKEND_URL}/reviews/${reviewId} failed:`, err);
			return fail(503, { error: 'The server is unavailable. Please try again later.' });
		}

		if (response.status === 403) {
			return fail(403, { error: 'You do not have permission to delete this review.' });
		}
		if (!response.ok && response.status !== 204) {
			return fail(500, { error: 'Failed to delete review.' });
		}

		return { success: true };
	}
};
