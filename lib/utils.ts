import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function generateOrderCode() {
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const digits = "0123456789";
  const alphabet = letters + digits;
  const letterPosition = Math.floor(Math.random() * 6);
  const digitPosition = (letterPosition + 1 + Math.floor(Math.random() * 5)) % 6;

  return Array.from({ length: 6 }, (_, index) => {
    const characters =
      index === letterPosition
        ? letters
        : index === digitPosition
          ? digits
          : alphabet;

    return characters.charAt(Math.floor(Math.random() * characters.length));
  }).join("");
}
