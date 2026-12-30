<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Auth\Events\Registered;
use Illuminate\Auth\Events\Verified;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password as PasswordRule;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function csrfCookie(Request $request): JsonResponse
    {
        return response()->json(['csrf' => 'ready'])->withCookie(cookie(
            'XSRF-TOKEN', $request->session()->token(), 120, '/', null,
            $request->isSecure(), false, false, 'lax'
        ));
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json(['user' => $request->user() ? $this->userPayload($request->user()) : null]);
    }

    public function register(Request $request): JsonResponse
    {
        $request->merge([
            'username' => Str::lower(trim((string) $request->input('username'))),
            'email' => Str::lower(trim((string) $request->input('email'))),
        ]);
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'username' => ['required', 'string', 'min:3', 'max:30', 'alpha_dash', 'unique:users,username'],
            'email' => ['required', 'email:rfc', 'max:254', 'unique:users,email'],
            'password' => ['required', 'confirmed', PasswordRule::min(10)->letters()->mixedCase()->numbers()],
            'terms' => ['accepted'],
        ]);

        $user = User::create([
            'name' => trim($validated['name']),
            'username' => Str::lower($validated['username']),
            'email' => Str::lower($validated['email']),
            'password' => $validated['password'],
        ]);
        $user->refresh();

        event(new Registered($user));
        Auth::login($user);
        $request->session()->regenerate();

        return response()->json(['user' => $this->userPayload($user)], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'username' => ['required', 'string', 'max:80'],
            'password' => ['required', 'string', 'max:128'],
            'remember' => ['sometimes', 'boolean'],
        ]);
        $key = 'auth-login:'.Str::lower($validated['username']).'|'.$request->ip();

        if (RateLimiter::tooManyAttempts($key, 5)) {
            $message = 'Too many sign-in attempts. Try again in '.RateLimiter::availableIn($key).' seconds.';
            return response()->json(['message' => $message, 'errors' => ['username' => [$message]]], 429);
        }

        $authenticated = Auth::attempt([
            'username' => Str::lower(trim($validated['username'])),
            'password' => $validated['password'],
        ], (bool) ($validated['remember'] ?? false));

        if (! $authenticated) {
            RateLimiter::hit($key, 60);
            throw ValidationException::withMessages(['username' => 'The username or password is incorrect.']);
        }

        RateLimiter::clear($key);
        $request->session()->regenerate();

        return response()->json(['user' => $this->userPayload($request->user())]);
    }

    public function logout(Request $request): JsonResponse
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(['message' => 'Signed out.']);
    }

    public function resendVerification(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user->hasVerifiedEmail()) $user->sendEmailVerificationNotification();

        return response()->json(['message' => 'A verification link has been sent if your email is not already verified.']);
    }

    public function verifyEmail(Request $request, User $user, string $hash): RedirectResponse
    {
        abort_unless(hash_equals(sha1($user->getEmailForVerification()), $hash), 403);
        if (! $user->hasVerifiedEmail()) {
            $user->markEmailAsVerified();
            event(new Verified($user));
        }

        return redirect()->away(rtrim(config('app.frontend_url'), '/').'/auth?verified=1');
    }

    public function favorites(Request $request): JsonResponse
    {
        abort_unless($request->user()->hasPermission('favorites.manage'), 403);
        return response()->json(['data' => $request->user()->favorites()->orderByDesc('created_at')->get(['id', 'kind', 'item_key'])]);
    }

    public function addFavorite(Request $request): JsonResponse
    {
        abort_unless($request->user()->hasPermission('favorites.manage'), 403);
        $validated = $request->validate([
            'kind' => ['required', 'in:image,structure'],
            'item_key' => ['required', 'string', 'max:160', 'regex:/^[A-Za-z0-9._:-]+$/'],
        ]);
        $favorite = $request->user()->favorites()->firstOrCreate($validated);

        return response()->json(['data' => $favorite->only(['id', 'kind', 'item_key'])], 201);
    }

    public function removeFavorite(Request $request, int $favorite): JsonResponse
    {
        abort_unless($request->user()->hasPermission('favorites.manage'), 403);
        $request->user()->favorites()->whereKey($favorite)->delete();

        return response()->json(['message' => 'Favorite removed.']);
    }

    private function userPayload(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'username' => $user->username,
            'email' => $user->email,
            'email_verified_at' => $user->email_verified_at,
            'role' => $user->role,
            'permissions' => $user->role === 'admin'
                ? ['anatomy.read', 'favorites.manage', 'profile.read', 'users.manage']
                : ['anatomy.read', 'favorites.manage', 'profile.read'],
        ];
    }
}
