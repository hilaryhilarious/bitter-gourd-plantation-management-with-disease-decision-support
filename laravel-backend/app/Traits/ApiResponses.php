<?php

namespace App\Traits;

use Illuminate\Http\JsonResponse;

trait ApiResponses
{
    /**
     * Return a successful HTTP 200 response.
     */
    protected function ok(
        string $message,
        mixed $data = null
    ): JsonResponse {
        return $this->success($message, $data, 200);
    }

    /**
     * Return a successful response with the specified status.
     */
    protected function success(
        string $message,
        mixed $data = null,
        int $statusCode = 200
    ): JsonResponse {
        return response()->json([
            'data' => $data,
            'message' => $message,
            'status' => $statusCode,
        ], $statusCode);
    }

    /**
     * Return errors in a consistent structure.
     */
    protected function error(
        string|array $errors = [],
        ?int $statusCode = null
    ): JsonResponse {
        $status = $statusCode
            ?? (is_array($errors)
                ? ($errors[0]['status'] ?? 500)
                : 400);

        if ($status < 400 || $status > 599) {
            $status = 500;
        }

        if (is_string($errors)) {
            $errors = [
                [
                    'status' => $status,
                    'message' => $errors,
                    'source' => '',
                ],
            ];
        }

        return response()->json([
            'errors' => $errors,
        ], $status);
    }

    /**
     * Return an authorization failure response.
     */
    protected function notAuthorized(string $message): JsonResponse
    {
        return $this->error($message, 403);
    }
}