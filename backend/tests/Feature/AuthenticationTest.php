<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class AuthenticationTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_creates_a_verified_flow_account_and_signs_in(): void
    {
        Notification::fake();

        $response = $this->postJson('/api/v1/auth/register', [
            'name' => 'Taylor Morgan',
            'username' => 'Taylor_M',
            'email' => 'TAYLOR@example.test',
            'password' => 'StrongPass123',
            'password_confirmation' => 'StrongPass123',
            'terms' => true,
        ]);

        $response->assertCreated()
            ->assertJsonPath('user.username', 'taylor_m')
            ->assertJsonPath('user.email', 'taylor@example.test')
            ->assertJsonPath('user.role', 'learner');

        $this->assertAuthenticatedAs(User::where('username', 'taylor_m')->first());
        $this->assertDatabaseHas('users', [
            'username' => 'taylor_m',
            'email' => 'taylor@example.test',
            'role' => 'learner',
        ]);
        Notification::assertSentTo(User::where('username', 'taylor_m')->first(), VerifyEmail::class);
    }

    public function test_login_accepts_username_and_logout_clears_the_session(): void
    {
        $user = User::create([
            'name' => 'Taylor Morgan',
            'username' => 'taylor_m',
            'email' => 'taylor@example.test',
            'password' => 'StrongPass123',
        ]);

        $this->postJson('/api/v1/auth/login', [
            'username' => 'TAYLOR_M',
            'password' => 'StrongPass123',
            'remember' => false,
        ])->assertOk()->assertJsonPath('user.id', $user->id);

        $this->assertAuthenticatedAs($user);
        $this->postJson('/api/v1/auth/logout')->assertOk();
        $this->assertGuest('web');
    }

    public function test_invalid_login_is_rejected_without_authenticating(): void
    {
        $this->postJson('/api/v1/auth/login', [
            'username' => 'unknown',
            'password' => 'WrongPass123',
        ])->assertUnprocessable()->assertJsonValidationErrors('username');

        $this->assertGuest('web');
    }

    public function test_favorites_are_private_to_the_authenticated_owner(): void
    {
        $owner = User::create([
            'name' => 'Taylor Morgan',
            'username' => 'taylor_m',
            'email' => 'taylor@example.test',
            'password' => Hash::make('StrongPass123'),
        ]);
        $other = User::create([
            'name' => 'Alex Smith',
            'username' => 'alex_s',
            'email' => 'alex@example.test',
            'password' => Hash::make('StrongPass123'),
        ]);

        $this->postJson('/api/v1/auth/favorites', ['kind' => 'image', 'item_key' => 'radius-front'])
            ->assertUnauthorized();

        $this->actingAs($owner, 'web');
        $this->postJson('/api/v1/auth/favorites', ['kind' => 'image', 'item_key' => 'radius-front'])
            ->assertCreated()->assertJsonPath('data.item_key', 'radius-front');
        $this->getJson('/api/v1/auth/favorites')->assertOk()->assertJsonCount(1, 'data');

        $favoriteId = $owner->favorites()->firstOrFail()->id;
        $this->actingAs($other, 'web');
        $this->deleteJson("/api/v1/auth/favorites/{$favoriteId}")->assertOk();
        $this->assertDatabaseHas('user_favorites', ['id' => $favoriteId, 'user_id' => $owner->id]);
    }
}
