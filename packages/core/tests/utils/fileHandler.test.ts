/**
 * Tests for fileHandler utility
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, rmSync, writeFileSync, existsSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';
import {
  readFile,
  writeFile,
  fileExists,
  deleteFile,
  readJsonFile,
  writeJsonFile,
} from '../../src/utils/fileHandler.js';

describe('fileHandler', () => {
  let testDir: string;

  beforeEach(() => {
    // Create unique temp directory for each test
    testDir = join(tmpdir(), `filehandler-test-${Date.now()}`);
    mkdirSync(testDir, { recursive: true });
  });

  afterEach(() => {
    // Clean up test directory
    if (existsSync(testDir)) {
      rmSync(testDir, { recursive: true, force: true });
    }
  });

  describe('readFile', () => {
    it('should read text file content', async () => {
      const filePath = join(testDir, 'test.txt');
      writeFileSync(filePath, 'Hello, World!', 'utf-8');

      const content = await readFile(filePath);

      expect(content).toBe('Hello, World!');
    });

    it('should throw error for non-existent file', async () => {
      const filePath = join(testDir, 'nonexistent.txt');

      await expect(readFile(filePath)).rejects.toThrow();
    });

    it('should read empty file', async () => {
      const filePath = join(testDir, 'empty.txt');
      writeFileSync(filePath, '', 'utf-8');

      const content = await readFile(filePath);

      expect(content).toBe('');
    });

    it('should read file with UTF-8 characters', async () => {
      const filePath = join(testDir, 'utf8.txt');
      const utf8Content = 'Hei maailma! 你好世界! 🌍';
      writeFileSync(filePath, utf8Content, 'utf-8');

      const content = await readFile(filePath);

      expect(content).toBe(utf8Content);
    });
  });

  describe('writeFile', () => {
    it('should write text content to file', async () => {
      const filePath = join(testDir, 'output.txt');
      const content = 'Test content';

      await writeFile(filePath, content);

      const readContent = await readFile(filePath);
      expect(readContent).toBe(content);
    });

    it('should overwrite existing file', async () => {
      const filePath = join(testDir, 'overwrite.txt');
      writeFileSync(filePath, 'Old content', 'utf-8');

      await writeFile(filePath, 'New content');

      const content = await readFile(filePath);
      expect(content).toBe('New content');
    });

    it('should create directory if it does not exist', async () => {
      const nestedPath = join(testDir, 'nested', 'deep', 'file.txt');

      await writeFile(nestedPath, 'Content');

      expect(existsSync(nestedPath)).toBe(true);
      const content = await readFile(nestedPath);
      expect(content).toBe('Content');
    });

    it('should write UTF-8 characters correctly', async () => {
      const filePath = join(testDir, 'utf8-write.txt');
      const utf8Content = 'Äöå ÅÄÖ 日本語 🎉';

      await writeFile(filePath, utf8Content);

      const content = await readFile(filePath);
      expect(content).toBe(utf8Content);
    });
  });

  describe('fileExists', () => {
    it('should return true for existing file', async () => {
      const filePath = join(testDir, 'exists.txt');
      writeFileSync(filePath, 'content', 'utf-8');

      const exists = await fileExists(filePath);

      expect(exists).toBe(true);
    });

    it('should return false for non-existent file', async () => {
      const filePath = join(testDir, 'does-not-exist.txt');

      const exists = await fileExists(filePath);

      expect(exists).toBe(false);
    });

    it('should return true for existing directory', async () => {
      const dirPath = join(testDir, 'subdir');
      mkdirSync(dirPath);

      const exists = await fileExists(dirPath);

      expect(exists).toBe(true);
    });
  });

  describe('deleteFile', () => {
    it('should delete existing file', async () => {
      const filePath = join(testDir, 'delete-me.txt');
      writeFileSync(filePath, 'content', 'utf-8');

      await deleteFile(filePath);

      expect(existsSync(filePath)).toBe(false);
    });

    it('should not throw error for non-existent file', async () => {
      const filePath = join(testDir, 'never-existed.txt');

      await expect(deleteFile(filePath)).resolves.not.toThrow();
    });
  });

  describe('readJsonFile', () => {
    it('should read and parse JSON file', async () => {
      const filePath = join(testDir, 'data.json');
      const data = { name: 'Test', value: 42, nested: { key: 'value' } };
      writeFileSync(filePath, JSON.stringify(data), 'utf-8');

      const result = await readJsonFile(filePath);

      expect(result).toEqual(data);
    });

    it('should throw error for invalid JSON', async () => {
      const filePath = join(testDir, 'invalid.json');
      writeFileSync(filePath, '{ invalid json }', 'utf-8');

      await expect(readJsonFile(filePath)).rejects.toThrow();
    });

    it('should read empty JSON object', async () => {
      const filePath = join(testDir, 'empty.json');
      writeFileSync(filePath, '{}', 'utf-8');

      const result = await readJsonFile(filePath);

      expect(result).toEqual({});
    });

    it('should read JSON array', async () => {
      const filePath = join(testDir, 'array.json');
      const data = [1, 2, 3, 'four', { five: 5 }];
      writeFileSync(filePath, JSON.stringify(data), 'utf-8');

      const result = await readJsonFile(filePath);

      expect(result).toEqual(data);
    });
  });

  describe('writeJsonFile', () => {
    it('should write object as JSON file', async () => {
      const filePath = join(testDir, 'output.json');
      const data = { test: 'data', number: 123 };

      await writeJsonFile(filePath, data);

      const content = await readFile(filePath);
      expect(JSON.parse(content)).toEqual(data);
    });

    it('should write pretty-printed JSON', async () => {
      const filePath = join(testDir, 'pretty.json');
      const data = { a: 1, b: 2 };

      await writeJsonFile(filePath, data);

      const content = await readFile(filePath);
      expect(content).toContain('\n'); // Should have newlines for pretty print
      expect(JSON.parse(content)).toEqual(data);
    });

    it('should write JSON array', async () => {
      const filePath = join(testDir, 'array-out.json');
      const data = [{ id: 1 }, { id: 2 }];

      await writeJsonFile(filePath, data);

      const result = await readJsonFile(filePath);
      expect(result).toEqual(data);
    });

    it('should create directory if it does not exist', async () => {
      const nestedPath = join(testDir, 'json', 'nested', 'data.json');
      const data = { nested: true };

      await writeJsonFile(nestedPath, data);

      expect(existsSync(nestedPath)).toBe(true);
      const result = await readJsonFile(nestedPath);
      expect(result).toEqual(data);
    });
  });

  describe('Integration tests', () => {
    it('should handle multiple file operations in sequence', async () => {
      const filePath = join(testDir, 'sequence.txt');

      // Write
      await writeFile(filePath, 'First');
      expect(await fileExists(filePath)).toBe(true);

      // Read
      let content = await readFile(filePath);
      expect(content).toBe('First');

      // Overwrite
      await writeFile(filePath, 'Second');
      content = await readFile(filePath);
      expect(content).toBe('Second');

      // Delete
      await deleteFile(filePath);
      expect(await fileExists(filePath)).toBe(false);
    });

    it('should handle JSON roundtrip', async () => {
      const filePath = join(testDir, 'roundtrip.json');
      const originalData = {
        string: 'text',
        number: 42,
        boolean: true,
        null: null,
        array: [1, 2, 3],
        object: { nested: 'value' },
      };

      await writeJsonFile(filePath, originalData);
      const readData = await readJsonFile(filePath);

      expect(readData).toEqual(originalData);
    });
  });
});
