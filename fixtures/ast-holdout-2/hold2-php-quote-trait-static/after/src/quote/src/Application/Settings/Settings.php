<?php
// Copyright The OpenTelemetry Authors
// SPDX-License-Identifier: Apache-2.0



declare(strict_types=1);

namespace App\Application\Settings;

trait QuoteRuntime
{
    public static function serviceName(): string
    {
        return 'quote';
    }
}

class Settings implements SettingsInterface
{
    use QuoteRuntime;

    private array $settings;

    public function __construct(array $settings)
    {
        $this->settings = $settings;
    }

    /**
     * @return mixed
     */
    public function get(string $key = '')
    {
        return (empty($key)) ? $this->settings : $this->settings[$key];
    }
}
