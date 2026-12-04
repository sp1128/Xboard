<?php

namespace App\Console\Commands;

use App\Models\Order;
use App\Models\Payment;
use Illuminate\Console\Command;

/**
 * 智易收订单轮询兜底：支付宝 Agent 收款单的异步通知可能不到达，
 * 定时主动查 24 小时内未支付的智易收订单，查到已付（且金额足额）就自动开通。
 * 取代原来放在插件目录里、写死 /www 路径的 plugins-core/Zhiyishou/poll.php。
 */
class PollZhiyishouOrders extends Command
{
    protected $signature = 'zhiyishou:poll';

    protected $description = '主动查询智易收待支付订单，已付款的自动开通';

    public function handle(): int
    {
        if (!class_exists(\Plugin\Zhiyishou\Plugin::class)) {
            $file = base_path('plugins-core/Zhiyishou/Plugin.php');
            if (!is_file($file)) {
                $this->warn('未找到智易收插件');
                return self::SUCCESS;
            }
            require_once $file;
        }

        $payment = Payment::where('payment', 'Zhiyishou')->first();
        if (!$payment) {
            $this->info('未配置智易收支付方式');
            return self::SUCCESS;
        }

        $orders = Order::where('payment_id', $payment->id)
            ->where('status', Order::STATUS_PENDING)
            ->where('created_at', '>=', time() - 86400)
            ->orderBy('id')
            ->get();

        $this->info('待支付订单：' . $orders->count());
        $paid = 0;
        foreach ($orders as $order) {
            if (\Plugin\Zhiyishou\Plugin::syncOrder($order)) {
                $paid++;
                $this->line("{$order->trade_no} 已开通");
            }
        }
        $this->info("本次开通：{$paid}");

        return self::SUCCESS;
    }
}
