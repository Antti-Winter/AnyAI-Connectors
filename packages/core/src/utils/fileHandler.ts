/**
 * File handling utilities
 * @packageDocumentation
 */

import { readFile as fsReadFile, writeFile as fsWriteFile, unlink, mkdir } from 'fs/promises';
import { access, constants } from 'fs/promises';
import { dirname } from 'path';

/**
 * Read file content as UTF-8 string
 * @param filePath - Absolute path to file
 * @returns File content as string
 * @throws Error if file cannot be read
 */
export async function readFile(filePath: string): Promise<string> {
  return await fsReadFile(filePath, 'utf-8');
}

/**
 * Write string content to file
 * Creates parent directories if they don't exist
 * @param filePath - Absolute path to file
 * @param content - Content to write
 * @throws Error if file cannot be written
 */
export async function writeFile(filePath: string, content: string): Promise<void> {
  // Ensure parent directory exists
  const dir = dirname(filePath);
  await mkdir(dir, { recursive: true });

  await fsWriteFile(filePath, content, 'utf-8');
}

/**
 * Check if file or directory exists
 * @param filePath - Path to check
 * @returns True if path exists, false otherwise
 */
export async function fileExists(filePath: string): Promise<boolean> {
  try {
    await access(filePath, constants.F_OK);
    return true;
  } catch {
    return false;
  }
}

/**
 * Delete file
 * Does not throw error if file doesn't exist
 * @param filePath - Path to file to delete
 */
export async function deleteFile(filePath: string): Promise<void> {
  try {
    await unlink(filePath);
  } catch (error: unknown) {
    // Ignore ENOENT (file doesn't exist)
    if (error && typeof error === 'object' && 'code' in error && error.code !== 'ENOENT') {
      throw error;
    }
  }
}

/**
 * Read and parse JSON file
 * @param filePath - Path to JSON file
 * @returns Parsed JSON data
 * @throws Error if file cannot be read or JSON is invalid
 */
export async function readJsonFile<T = unknown>(filePath: string): Promise<T> {
  const content = await readFile(filePath);
  return JSON.parse(content) as T;
}

/**
 * Write data as JSON file with pretty formatting
 * Creates parent directories if they don't exist
 * @param filePath - Path to JSON file
 * @param data - Data to write
 * @throws Error if file cannot be written
 */
export async function writeJsonFile(filePath: string, data: unknown): Promise<void> {
  const json = JSON.stringify(data, null, 2);
  await writeFile(filePath, json);
}
