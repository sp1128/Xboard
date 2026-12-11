<?php

namespace Tests\Feature\Admin;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * 新版后台入口 /{secure_path}/next：返回 SPA 外壳，按 Vite manifest 注入构建产物，
 * 并把后台路径等配置写进 window.settings（JSON 转义，避免站点名称里的引号破坏脚本）。
 */
class AdminNextPageTest extends TestCase
{
    use RefreshDatabase;

    private function securePath(): string
    {
        // 与 routes/web.php 注册路由时的取值方式一致
        return admin_setting('secure_path', admin_setting('frontend_admin_path', hash('crc32b', config('app.key'))));
    }

    public function test_next_admin_page_renders_shell_with_built_assets(): void
    {
        $path = $this->securePath();
        $response = $this->get('/' . $path . '/next');

        $response->assertOk();
        $response->assertSee('<div id="root">', false);
        $response->assertSee('"secure_path":' . json_encode($path), false);

        $manifest = json_decode(file_get_contents(public_path('assets/admin-next/.vite/manifest.json')), true);
        $entry = $manifest['index.html'];
        $response->assertSee('/assets/admin-next/' . $entry['file'], false);
        foreach ($entry['css'] ?? [] as $css) {
            $response->assertSee('/assets/admin-next/' . $css, false);
        }
    }

    public function test_old_admin_page_is_unchanged(): void
    {
        $this->get('/' . $this->securePath())->assertOk()->assertSee('<div id="root"></div>', false);
    }
}
