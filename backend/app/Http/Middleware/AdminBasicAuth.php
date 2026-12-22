<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AdminBasicAuth
{
    public function handle(Request $request, Closure $next): Response
    {
        $expectedUser = env('ADMIN_USER', 'admin');
        $expectedPass = env('ADMIN_PASSWORD', 'togojobs');

        if ($request->getUser() !== $expectedUser || $request->getPassword() !== $expectedPass) {
            return response('Unauthorized', 401, [
                'WWW-Authenticate' => 'Basic realm="TogoJobs Admin"',
            ]);
        }

        return $next($request);
    }
}
