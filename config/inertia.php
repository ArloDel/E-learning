<?php

return [
    /*
    | Where assertInertia() looks for page components. The package default is
    | "js/Pages"; ours is lowercase, which matters on case-sensitive systems.
    */
    'testing' => [
        'ensure_pages_exist' => true,
        'page_paths' => [resource_path('js/pages')],
        'page_extensions' => ['tsx'],
    ],
];
