<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\LoginUserRequest;
use App\Http\Requests\Api\RegisterUserRequest;
use App\Models\Role;
use App\Models\User;
use App\Traits\ApiResponses;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use PHPOpenSourceSaver\JWTAuth\JWTGuard;

class AuthController extends Controller
{
    use ApiResponses;

    public function register(
        RegisterUserRequest $request
    ): JsonResponse {
        $data = $request->validated();

        $token = DB::transaction(function () use ($data) {
            $caretakerRole = Role::query()
                ->where('role_name', Role::CARETAKER)
                ->sole();

            $user = new User();

            $user->name = $data['name'];
            $user->email = $data['email'];
            $user->municipality = $data['municipality'];
            $user->contact_number = $data['contact_number'] ?? null;

            $user->password = Hash::make($data['password']);

            // Never accept these values from public registration.
            $user->role_id = $caretakerRole->role_id;
            $user->status = 'active';

            $user->save();

            return Auth::guard('api')->login($user);
        });

        // HTTP 200 follows the activity guide's registration example.
        return $this->ok(
            'Registered successfully',
            $this->formatToken($token)
        );
    }

    public function login(
        LoginUserRequest $request
    ): JsonResponse {
        $credentials = $request->validated();

        // Inactive accounts cannot obtain a token.
        $credentials['status'] = 'active';

        $token = Auth::guard('api')->attempt($credentials);

        if (!$token) {
            return $this->error('Invalid credentials', 401);
        }

        return $this->ok(
            'Login successful',
            $this->formatToken($token)
        );
    }

    public function me(): JsonResponse
    {
        /** @var User|null $user */
        $user = Auth::guard('api')->user();

        if (!$user) {
            return $this->error('Unauthenticated.', 401);
        }

        return $this->ok(
            'User retrieved',
            $user->load('role')
        );
    }

    /**
     * Refresh the token and its server-assigned abilities.
     */
    public function refresh(): JsonResponse
    {
        /** @var JWTGuard $guard */
        $guard = Auth::guard('api');

        /** @var User|null $user */
        $user = $guard->user();

        if (! $user || $user->status !== 'active') {
            return $this->error('Unauthenticated.', 401);
        }

        $token = $guard
            ->claims($user->getJWTCustomClaims())
            ->refresh();

        return $this->ok(
            'Token refreshed',
            $this->formatToken($token)
        );
    }

    public function logout(): JsonResponse
    {
        Auth::guard('api')->logout();

        return $this->ok(
            'Successfully logged out',
            null
        );
    }

    protected function formatToken(string $token): array
    {
        /** @var JWTGuard $guard */
        $guard = Auth::guard('api');

        return [
            'access_token' => $token,
            'token_type' => 'bearer',
            'expires_in' => $guard->factory()->getTTL() * 60,
        ];
    }
}
