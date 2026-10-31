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
     * Return a success response with the specified HTTP status.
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
     * Return an error response with the specified HTTP status.
     */
    protected function error(
        string $message,
        int $statusCode
    ): JsonResponse {
        return response()->json([
            'message' => $message,
            'status' => $statusCode,
        ], $statusCode);
    }

    /**
     * Return a response when the user is not authorized.
     */
    protected function notAuthorized(string $message): JsonResponse
    {
        return $this->error($message, 403);
    }
}