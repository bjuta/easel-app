<?php
/**
 * Plugin Name: Easel Bridge
 * Description: Minimal WordPress bridge scaffold for Option C platform integration.
 * Version: 0.1.0
 */

if (!defined('ABSPATH')) {
    exit;
}

add_action('rest_api_init', function () {
    register_rest_route('easel/v1', '/health', [
        'methods' => 'GET',
        'callback' => function () {
            return ['status' => 'ok'];
        },
        'permission_callback' => '__return_true'
    ]);
});
