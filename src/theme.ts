import { createTheme } from '@mantine/core';

export const theme = createTheme({
  fontFamily:
    "'Era Serif', 'Era Serif More', 'Songti TC', 'Noto Serif CJK TC', 'PingFang TC', " +
    "'Microsoft JhengHei', serif",
  headings: { fontFamily: 'inherit', fontWeight: '600' },
  // Ink on paper instead of black on white
  black: '#1a1611',
  white: '#f3ecda',
  defaultRadius: 3,
  primaryColor: 'cinnabar',
  primaryShade: 7,
  colors: {
    cinnabar: [
      '#f5e6dc',
      '#ecd0c3',
      '#dfae9d',
      '#d18c78',
      '#c46d58',
      '#b95441',
      '#ae4535',
      '#a2392b',
      '#8a2a1d',
      '#74190e',
    ],
    // Replaces the cool gray of the borders and secondary text with the colors of old silk
    gray: [
      '#eee5cf',
      '#d9cbab',
      '#cdbd9a',
      '#b8a583',
      '#a08d6a',
      '#857351',
      '#6b5c42',
      '#40372a',
      '#2c251b',
      '#1a1611',
    ],
  },
});
