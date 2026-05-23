import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'initials', standalone: true, pure: true })
export class InitialsPipe implements PipeTransform {
  transform(value: string | null | undefined, max = 2): string {
    if (!value) return '';
    const parts = value.trim().split(/\s+/).slice(0, max);
    return parts.map((p) => p[0]?.toUpperCase() ?? '').join('');
  }
}
