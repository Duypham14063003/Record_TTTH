import type { BrowserWindow } from 'electron';

const IGNORED_CONSOLE_MESSAGES = [
  'dragEvent is not defined',
];

export function suppressNoisyConsoleMessages(window: BrowserWindow): void {
  window.webContents.on('console-message', (event, _level, message) => {
    if (IGNORED_CONSOLE_MESSAGES.some((pattern) => message.includes(pattern))) {
      event.preventDefault();
    }
  });
}
