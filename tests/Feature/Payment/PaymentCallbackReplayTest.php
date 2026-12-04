<?php

namespace Tests\Feature\Payment;

use App\Http\Controllers\V1\Guest\PaymentController;
use App\Models\Order;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * 支付回调重放：同一笔网关流水号（callback_no）已经开通过一张订单，
 * 不能再拿它去开通另一张订单。
 */
class PaymentCallbackReplayTest extends TestCase
{
    use RefreshDatabase;

    public function test_rejects_callback_no_already_used_by_another_order(): void
    {
        $this->makeOrder('2026120400000001', Order::STATUS_COMPLETED, 'INV-001');
        $target = $this->makeOrder('2026120499999999', Order::STATUS_PENDING);

        $this->assertFalse($this->handle('2026120499999999', 'INV-001'));
        $this->assertSame(Order::STATUS_PENDING, (int) $target->fresh()->status);
        $this->assertNull($target->fresh()->callback_no);
    }

    public function test_already_processed_order_with_same_callback_no_is_idempotent(): void
    {
        // 网关重复推送同一张订单的回调：订单已不是待支付，直接返回成功
        $this->makeOrder('2026120400000001', Order::STATUS_COMPLETED, 'INV-001');

        $this->assertTrue($this->handle('2026120400000001', 'INV-001'));
    }

    private function handle(string $tradeNo, string $callbackNo): bool
    {
        $method = new \ReflectionMethod(PaymentController::class, 'handle');
        $method->setAccessible(true);
        return (bool) $method->invoke(new PaymentController(), $tradeNo, $callbackNo);
    }

    private function makeOrder(string $tradeNo, int $status, ?string $callbackNo = null): Order
    {
        $now = time();
        return Order::forceCreate([
            'user_id' => 1,
            'plan_id' => 1,
            'type' => 1,
            'period' => 'month_price',
            'trade_no' => $tradeNo,
            'callback_no' => $callbackNo,
            'total_amount' => 1000,
            'status' => $status,
            'created_at' => $now,
            'updated_at' => $now,
        ]);
    }
}
