<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">

        <title inertia>{{ config('app.name', 'rankwayAI') }}</title>
        <meta name="application-name" content="{{ config('app.name', 'rankwayAI') }}">
        <meta name="theme-color" content="#2563EB">
        <link rel="icon" href="/favicon.svg?v=11" type="image/svg+xml">
        <link rel="icon" href="/img/rankwayai-icon.png?v=11" type="image/png" sizes="any">
        <link rel="icon" href="/favicon-32.png?v=11" type="image/png" sizes="32x32">
        <link rel="icon" href="/favicon-16.png?v=11" type="image/png" sizes="16x16">
        <link rel="apple-touch-icon" href="/img/rankwayai-apple-touch.png?v=11">
        <link rel="shortcut icon" href="/favicon.ico?v=11">

        <link rel="preconnect" href="https://fonts.bunny.net">
        <link href="https://fonts.bunny.net/css?family=fraunces:500,600,700|outfit:500,600,700,800|plus-jakarta-sans:400,500,600,700,800&display=swap" rel="stylesheet" />

        @routes
        @viteReactRefresh
        @vite(['resources/js/app.jsx', "resources/js/Pages/{$page['component']}.jsx"])
        @inertiaHead
    </head>
    <body class="font-sans antialiased">
        @inertia
    </body>
</html>
