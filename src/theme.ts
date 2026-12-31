import { createTheme } from '@mantine/core';

export const theme = createTheme({
  fontFamily:
    "'Songti TC', 'Noto Serif CJK TC', 'Noto Serif TC', 'Source Han Serif TC', 'Songti SC', " +
    "'PingFang TC', 'Microsoft JhengHei', serif",
  headings: { fontFamily: 'inherit' },
  black: '#1b1510',
  defaultRadius: 2,
  primaryColor: 'cinnabar',
  primaryShade: 7,
  colors: {
    cinnabar: [
      '#faeee6',
      '#f0d6c8',
      '#e2b09c',
      '#d3886e',
      '#c5644a',
      '#b84a33',
      '#aa3826',
      '#9c2a1c',
      '#832116',
      '#661810',
    ],
    // Replaces the cool gray of the borders and secondary text with the colors of old paper
    gray: [
      '#f9f2e0',
      '#ece0c3',
      '#dfcfa9',
      '#cdb88c',
      '#b9a274',
      '#96815a',
      '#7d6a47',
      '#54452f',
      '#3a2f20',
      '#1b1510',
    ],
  },
  components: {
    Input: {
      styles: {
        input: {
          backgroundColor: 'var(--paper-light)',
          borderColor: 'var(--mantine-color-gray-5)',
        },
      },
    },
    Checkbox: {
      styles: { input: { borderColor: 'var(--mantine-color-gray-6)' } },
    },
  },
});
