import { Injectable, NotFoundException } from '@nestjs/common';

export type TargetKind = 'restaurant' | 'dish';

export interface ImageTarget {
  kind: TargetKind;
  id: number;
  restaurantId: number; // who owns it: a restaurant owner matches this
  imageKey?: string;
  thumbKey?: string;
}

// Stand-in for the Day 55 and 56 repositories. Replace with them once they exist.
@Injectable()
export class CatalogRepository {
  private readonly targets = new Map<string, ImageTarget>();

  constructor() {
    for (let id = 1; id <= 4; id++) {
      this.add({ kind: 'restaurant', id, restaurantId: id });
    }
    const dishRestaurants = [1, 1, 2, 2, 3, 3, 4, 4];
    dishRestaurants.forEach((restaurantId, i) =>
      this.add({ kind: 'dish', id: i + 1, restaurantId }),
    );
  }

  find(kind: TargetKind, id: number): ImageTarget | undefined {
    return this.targets.get(`${kind}:${id}`);
  }

  // Returns the previous keys so the caller can delete those files after a successful write.
  async setImages(
    kind: TargetKind,
    id: number,
    keys: { imageKey: string; thumbKey: string },
  ): Promise<{ imageKey?: string; thumbKey?: string }> {
    const target = this.find(kind, id);
    if (!target) {
      throw new NotFoundException(`${kind} not found`);
    }
    const previous = { imageKey: target.imageKey, thumbKey: target.thumbKey };
    target.imageKey = keys.imageKey;
    target.thumbKey = keys.thumbKey;
    return previous;
  }

  private add(target: Omit<ImageTarget, 'imageKey' | 'thumbKey'>): void {
    this.targets.set(`${target.kind}:${target.id}`, target);
  }
}
