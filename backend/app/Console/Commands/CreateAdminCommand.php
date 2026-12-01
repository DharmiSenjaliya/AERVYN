<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;

class CreateAdminCommand extends Command
{
    protected $signature = 'aervyn:create-admin {--name=} {--email=} {--password=}';

    protected $description = 'Create or promote an initial administrator account securely for a clean AERVYN installation';

    public function handle(): int
    {
        $name = trim((string) ($this->option('name') ?: $this->ask('Administrator Display Name', 'Studio Administrator')));
        $email = trim((string) ($this->option('email') ?: $this->ask('Administrator Email Address')));
        $password = (string) ($this->option('password') ?: $this->secret('Administrator Password (minimum 8 characters)'));

        $validator = Validator::make([
            'name' => $name,
            'email' => $email,
            'password' => $password,
        ], [
            'name' => 'required|string|min:2|max:120',
            'email' => 'required|email|max:160',
            'password' => 'required|string|min:8|max:128',
        ]);

        if ($validator->fails()) {
            foreach ($validator->errors()->all() as $error) {
                $this->error($error);
            }
            return self::FAILURE;
        }

        $user = User::updateOrCreate(
            ['email' => strtolower($email)],
            [
                'name' => $name,
                'password' => Hash::make($password),
                'role' => 'admin',
                'is_active' => true,
            ]
        );

        $this->info("Administrator ready: {$user->email} (role: {$user->role})");

        return self::SUCCESS;
    }
}
