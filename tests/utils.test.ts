// @vitest-environment node
import { describe, expect, test, beforeEach, afterEach, vi } from 'vitest';
import { debounce, deepCopy } from '../js/utils.js';

describe('Utils', () => {
  describe('debounce', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.runOnlyPendingTimers();
      vi.useRealTimers();
    });

    test('should delay function execution', () => {
      const mockFn = vi.fn();
      const debouncedFn = debounce(mockFn, 100);

      debouncedFn();
      expect(mockFn).not.toHaveBeenCalled();

      vi.advanceTimersByTime(100);
      expect(mockFn).toHaveBeenCalledTimes(1);
    });

    test('should cancel previous call if called again within delay', () => {
      const mockFn = vi.fn();
      const debouncedFn = debounce(mockFn, 100);

      debouncedFn();
      vi.advanceTimersByTime(50);
      debouncedFn();
      vi.advanceTimersByTime(50);

      expect(mockFn).not.toHaveBeenCalled();

      vi.advanceTimersByTime(50);
      expect(mockFn).toHaveBeenCalledTimes(1);
    });

    test('should pass arguments to debounced function', () => {
      const mockFn = vi.fn();
      const debouncedFn = debounce(mockFn, 100);

      debouncedFn('arg1', 'arg2');
      vi.advanceTimersByTime(100);

      expect(mockFn).toHaveBeenCalledWith('arg1', 'arg2');
    });

    test('should use default delay of 150ms when not specified', () => {
      const mockFn = vi.fn();
      const debouncedFn = debounce(mockFn);

      debouncedFn();
      vi.advanceTimersByTime(100);
      expect(mockFn).not.toHaveBeenCalled();

      vi.advanceTimersByTime(50);
      expect(mockFn).toHaveBeenCalledTimes(1);
    });

    test('should handle multiple rapid calls correctly', () => {
      const mockFn = vi.fn();
      const debouncedFn = debounce(mockFn, 100);

      debouncedFn();
      vi.advanceTimersByTime(20);
      debouncedFn();
      vi.advanceTimersByTime(20);
      debouncedFn();
      vi.advanceTimersByTime(20);
      debouncedFn();

      expect(mockFn).not.toHaveBeenCalled();

      vi.advanceTimersByTime(100);
      expect(mockFn).toHaveBeenCalledTimes(1);
    });

    test('should preserve context when calling debounced function', () => {
      const obj = {
        value: 42,
        method: vi.fn(function (this: any) {
          return this.value;
        }),
      };
      const debouncedMethod = debounce(obj.method.bind(obj), 100);

      debouncedMethod();
      vi.advanceTimersByTime(100);

      expect(obj.method).toHaveBeenCalled();
    });
  });

  describe('deepCopy', () => {
    test('should deep copy simple objects', () => {
      const obj = { a: 1, b: 2 };
      const copy = deepCopy(obj);

      expect(copy).toEqual(obj);
      expect(copy).not.toBe(obj);
    });

    test('should deep copy nested objects', () => {
      const obj = { a: { b: { c: 3 } } };
      const copy = deepCopy(obj);

      copy.a.b.c = 5;
      expect(obj.a.b.c).toBe(3);
      expect(copy.a.b.c).toBe(5);
    });

    test('should deep copy arrays', () => {
      const arr = [1, 2, [3, 4]];
      const copy = deepCopy(arr) as any[];

      (copy[2] as any)[0] = 10;
      expect((arr[2] as any)[0]).toBe(3);
      expect((copy[2] as any)[0]).toBe(10);
    });

    test('should handle null and undefined values', () => {
      const obj = { a: null, b: undefined, c: 1 };
      const copy = deepCopy(obj);

      expect(copy.a).toBeNull();
      expect(copy.b).toBeUndefined();
      expect(copy.c).toBe(1);
    });

    test('should deep copy objects with various data types', () => {
      const obj = {
        string: 'test',
        number: 123,
        boolean: true,
        array: [1, 2, 3],
        nested: { a: 1, b: 2 },
      };
      const copy = deepCopy(obj);

      expect(copy).toEqual(obj);
      expect(copy).not.toBe(obj);
      expect(copy.nested).not.toBe(obj.nested);
      expect(copy.array).not.toBe(obj.array);
    });

    test('should handle empty objects and arrays', () => {
      const emptyObj = {};
      const emptyArr: any[] = [];

      expect(deepCopy(emptyObj)).toEqual({});
      expect(deepCopy(emptyArr)).toEqual([]);
    });

    test('should deep copy multi-level nested structures', () => {
      const obj = {
        level1: {
          level2: {
            level3: {
              level4: {
                value: 'deep',
              },
            },
          },
        },
      };
      const copy = deepCopy(obj);

      copy.level1.level2.level3.level4.value = 'modified';
      expect(obj.level1.level2.level3.level4.value).toBe('deep');
      expect(copy.level1.level2.level3.level4.value).toBe('modified');
    });

    test('should handle arrays of objects', () => {
      const arr = [
        { id: 1, name: 'one' },
        { id: 2, name: 'two' },
      ];
      const copy = deepCopy(arr);

      copy[0].name = 'modified';
      expect(arr[0].name).toBe('one');
      expect(copy[0].name).toBe('modified');
    });
  });
});
