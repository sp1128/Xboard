<?php

namespace Tests\Unit\Plugins;

use Plugin\Epay\Plugin;
use PHPUnit\Framework\TestCase;

require_once dirname(__DIR__, 3) . '/plugins-core/Epay/Plugin.php';

class EpayNotifyTest extends TestCase
{
    private const KEY = 'test-secret-key';
    private const PID = '1001';

    public function test_valid_notification_passes_and_strips_trade_no_suffix(): void
    {
        $params = $this->signed([
            'out_trade_no' => '2026120412345678-17331234561234',
            'name' => '订阅 Pro & 年付',
        ]);

        $this->assertSame([
            'trade_no' => '2026120412345678',
            'callback_no' => 'EP20261204000001',
            'amount' => 1000,
        ], $this->plugin()->notify($params));
    }

    public function test_trade_no_without_suffix_is_kept_as_is(): void
    {
        $result = $this->plugin()->notify($this->signed(['out_trade_no' => '2026120412345678']));

        $this->assertSame('2026120412345678', $result['trade_no']);
    }

    public function test_empty_values_do_not_participate_in_signature(): void
    {
        $params = $this->signed();
        $params['param'] = '';
        $params['extra'] = null;

        $this->assertIsArray($this->plugin()->notify($params));
    }

    public function test_rejects_wrong_signature(): void
    {
        $params = $this->signed();
        $params['sign'] = md5('forged');

        $this->assertFalse($this->plugin()->notify($params));
    }

    public function test_rejects_tampered_amount(): void
    {
        $params = $this->signed();
        $params['money'] = '0.01';

        $this->assertFalse($this->plugin()->notify($params));
    }

    public function test_rejects_signature_made_with_other_key(): void
    {
        $params = $this->signed([], 'another-key');

        $this->assertFalse($this->plugin()->notify($params));
    }

    public function test_rejects_pid_mismatch(): void
    {
        $this->assertFalse($this->plugin()->notify($this->signed(['pid' => '9999'])));
    }

    public function test_rejects_non_success_trade_status(): void
    {
        $this->assertFalse($this->plugin()->notify($this->signed(['trade_status' => 'WAIT_BUYER_PAY'])));
    }

    public function test_rejects_non_md5_sign_type(): void
    {
        $params = $this->signed();
        $params['sign_type'] = 'RSA';

        $this->assertFalse($this->plugin()->notify($params));
    }

    public function test_rejects_when_key_not_configured(): void
    {
        $plugin = $this->plugin(['key' => '']);

        $this->assertFalse($plugin->notify($this->signed([], '')));
    }

    public function test_rejects_missing_sign(): void
    {
        $params = $this->signed();
        unset($params['sign']);

        $this->assertFalse($this->plugin()->notify($params));
    }

    public function test_rejects_missing_trade_no(): void
    {
        $this->assertFalse($this->plugin()->notify($this->signed(['trade_no' => ''])));
    }

    public function test_rejects_array_values(): void
    {
        $params = $this->signed();
        $params['money'] = ['1.00'];

        $this->assertFalse($this->plugin()->notify($params));
    }

    private function plugin(array $config = []): Plugin
    {
        $plugin = new Plugin('epay');
        $plugin->setConfig(array_merge([
            'url' => 'https://pay.example.com',
            'pid' => self::PID,
            'key' => self::KEY,
        ], $config));
        return $plugin;
    }

    /**
     * 按 EPay V1 规则签名：去掉空值、按 key 排序、k=v 拼接（不做 URL 编码）后拼密钥取 MD5。
     */
    private function signed(array $overrides = [], string $key = self::KEY): array
    {
        $params = array_merge([
            'pid' => self::PID,
            'trade_no' => 'EP20261204000001',
            'out_trade_no' => '2026120412345678-17331234561234',
            'type' => 'alipay',
            'name' => '2026120412345678',
            'money' => '10.00',
            'trade_status' => 'TRADE_SUCCESS',
        ], $overrides);

        $signParams = array_filter($params, fn($v) => $v !== '' && $v !== null);
        ksort($signParams);
        $parts = [];
        foreach ($signParams as $k => $v) {
            $parts[] = $k . '=' . $v;
        }
        $params['sign'] = md5(implode('&', $parts) . $key);
        $params['sign_type'] = 'MD5';
        return $params;
    }
}
