import { expect, afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';
import * as matchers from '@testing-library/jest-dom';

// Расширяем матчеры Vitest матчерами из testing-library
expect.extend(matchers);

// Очищаем после каждого теста
afterEach(() => {
  cleanup();
});
