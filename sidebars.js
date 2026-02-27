// @ts-check

/** @type {import('@docusaurus/plugin-content-docs').SidebarsConfig} */
const sidebars = {
  docsSidebar: [
    'intro',
    {
      type: 'category',
      label: 'Guides',
      items: [
        'guides/task-management',
        'guides/reactive-state',
        'guides/collection-tracking',
      ],
    },
  ],
  apiSidebar: [
    {
      type: 'category',
      label: 'Core',
      collapsed: false,
      items: [
        'api/scope',
        'api/types',
      ],
    },
    {
      type: 'category',
      label: 'Reactive State',
      collapsed: false,
      items: [
        'api/value',
        'api/computed',
        'api/watch',
      ],
    },
    {
      type: 'category',
      label: 'Utilities',
      collapsed: false,
      items: [
        'api/timer',
        'api/promise',
      ],
    },
  ],
};

export default sidebars;
