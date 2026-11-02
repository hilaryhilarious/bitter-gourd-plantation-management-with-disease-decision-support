<?php

namespace App\Exceptions;

use App\Traits\ApiResponses;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Exceptions\Handler as ExceptionHandler;
use Illuminate\Validation\ValidationException;
use PHPOpenSourceSaver\JWTAuth\Exceptions\JWTException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Throwable;

class Handler extends ExceptionHandler
{
    use ApiResponses;

    /**
     * The inputs that are never flashed to the session.
     *
     * @var array<int, string>
     */
    protected $dontFlash = [
        'current_password',
        'password',
        'password_confirmation',
        'data.attributes.password',
    ];

    /**
     * Render an exception into an HTTP response.
     */
    public function render($request, Throwable $exception)
    {
        if (! $request->is('api/*')) {
            return parent::render($request, $exception);
        }

        if ($exception instanceof ValidationException) {
            $errors = [];

            foreach ($exception->errors() as $field => $messages) {
                foreach ($messages as $message) {
                    $errors[] = [
                        'status' => 422,
                        'message' => $message,
                        'source' => $field,
                    ];
                }
            }

            return $this->error($errors, 422);
        }

        if (
            $exception instanceof AuthenticationException
            || $exception instanceof JWTException
        ) {
            return $this->error('Unauthenticated.', 401);
        }

        if ($exception instanceof AuthorizationException) {
            return $this->error(
                'You are not authorized to perform this action.',
                $exception->status() ?? 403
            );
        }

        if ($exception instanceof ModelNotFoundException) {
            return $this->resourceNotFound(
                $exception->getModel()
            );
        }

        if ($exception instanceof NotFoundHttpException) {
            $previous = $exception->getPrevious();

            return $this->resourceNotFound(
                $previous instanceof ModelNotFoundException
                    ? $previous->getModel()
                    : 'Route'
            );
        }

        $status = $exception instanceof HttpExceptionInterface
            ? $exception->getStatusCode()
            : 500;

        $message = match ($status) {
            401 => 'Unauthenticated.',
            403 => 'You are not authorized to perform this action.',
            405 => 'This HTTP method is not allowed.',
            409 => 'The request conflicts with the current resource.',
            429 => 'Too many requests. Please try again later.',
            503 => 'The service is temporarily unavailable.',
            default => $status >= 500
                ? 'Server error.'
                : 'The request could not be completed.',
        };

        $source = '';

        if (config('app.debug') && $status >= 500) {
            $message = $exception->getMessage();

            $source = $exception->getFile()
                . ':'
                . $exception->getLine();
        }

        $response = $this->error([
            [
                'status' => $status,
                'message' => $message,
                'source' => $source,
            ],
        ], $status);

        if ($exception instanceof HttpExceptionInterface) {
            $response->headers->add(
                $exception->getHeaders()
            );
        }

        return $response;
    }

    /**
     * Return a missing-resource response.
     */
    private function resourceNotFound(string $source)
    {
        return $this->error([
            [
                'status' => 404,
                'message' => 'The resource cannot be found.',
                'source' => $source,
            ],
        ], 404);
    }
}