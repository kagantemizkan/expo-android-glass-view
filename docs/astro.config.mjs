// @ts-check
import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://kagantemizkan.github.io',
  base: '/expo-android-glass-view',
  integrations: [
    starlight({
      title: 'Glass for Android',
      logo: {
        light: './src/assets/logo-light.svg',
        dark: './src/assets/logo-dark.svg',
      },
      favicon: '/favicon.svg',
      description:
        'iOS 26 Liquid Glass for React Native on Android: glass views, morphing glass, a tab bar, a segmented control, a toggle, a slider and alerts.',
      social: [
        {
          icon: 'github',
          label: 'GitHub',
          href: 'https://github.com/kagantemizkan/expo-android-glass-view',
        },
      ],
      editLink: {
        baseUrl: 'https://github.com/kagantemizkan/expo-android-glass-view/edit/main/docs/',
      },
      customCss: ['./src/styles/custom.css'],
      head: [
        { tag: 'meta', attrs: { name: 'theme-color', content: '#3DDC84' } },
      ],
      sidebar: [
        {
          label: 'Start here',
          items: [
            { label: 'Introduction', slug: 'introduction' },
            { label: 'Installation', slug: 'installation' },
            { label: 'Backdrop source', slug: 'backdrop-source' },
          ],
        },
        {
          label: 'Components',
          items: [
            { label: 'Glass view', slug: 'components/glass-view' },
            { label: 'Container', slug: 'components/container' },
            { label: 'Morphing', slug: 'components/morphing' },
            { label: 'Tab bar', slug: 'components/tab-bar' },
            { label: 'Tab bar for navigation', slug: 'components/glass-tab-bar' },
            { label: 'Segmented control', slug: 'components/segmented-control' },
            { label: 'Toggle', slug: 'components/toggle' },
            { label: 'Slider', slug: 'components/slider' },
            { label: 'Alerts', slug: 'components/alerts' },
          ],
        },
        {
          label: 'API',
          items: [
            { label: 'useGlassAppearance', slug: 'api/use-glass-appearance' },
            { label: 'getBackdropInfo', slug: 'api/get-backdrop-info' },
          ],
        },
        {
          label: 'Guides',
          items: [
            { label: 'How it works', slug: 'guides/how-it-works' },
            { label: 'Performance', slug: 'guides/performance' },
            { label: 'Migrating from 1.x', slug: 'guides/migrating' },
            {
              label: 'Changelog',
              link: 'https://github.com/kagantemizkan/expo-android-glass-view/blob/main/CHANGELOG.md',
            },
          ],
        },
      ],
    }),
  ],
});
