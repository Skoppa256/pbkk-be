import { Injectable, BadRequestException } from '@nestjs/common';
import { CalculateCostDto } from './dto/calculate-cost.dto';

@Injectable()
export class ShippingService {
  private readonly BASE_URL = 'https://rajaongkir.komerce.id/api/v1';
  private readonly API_KEY = process.env.RAJAONGKIR_API_KEY!;
  private readonly ORIGIN = process.env.RAJAONGKIR_ORIGIN_DISTRICT_ID;

  private async rajaGet(path: string) {
    const res = await fetch(`${this.BASE_URL}${path}`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        key: this.API_KEY,
      },
    });

    if (!res.ok) {
      console.error(await res.text());
      throw new BadRequestException('Failed to fetch from RajaOngkir');
    }

    const json = await res.json();
    return json.data || json;
  }

  private async rajaPost(path: string, body: Record<string, any>) {
    const form = new URLSearchParams();
    for (const [k, v] of Object.entries(body)) {
      if (v !== undefined && v !== null) form.append(k, String(v));
    }

    const res = await fetch(`${this.BASE_URL}${path}`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        key: this.API_KEY,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: form.toString(),
    });

    if (!res.ok) {
      console.error(await res.text());
      throw new BadRequestException('Failed to fetch from RajaOngkir');
    }

    const json = await res.json();
    return json.data || json;
  }

  // PROVINCES
  async getProvinces() {
    return this.rajaGet('/destination/province');
  }

  // CITIES
  async getCities(provinceId: number) {
    if (!provinceId) throw new BadRequestException('province is required');
    return this.rajaGet(`/destination/city/${provinceId}`);
  }

  // SUBDISTRICTS (districts)
  async getSubdistricts(cityId: number) {
    if (!cityId) throw new BadRequestException('city is required');
    return this.rajaGet(`/destination/district/${cityId}`);
  }

  // SHIPPING COST
  async calculateCost(dto: CalculateCostDto) {
    if (!dto.destination || !dto.weight || !dto.courier) {
      throw new BadRequestException('destination, weight, courier required');
    }

    const response = await this.rajaPost('/calculate/domestic-cost', {
      origin: this.ORIGIN,
      destination: dto.destination,
      weight: dto.weight,
      courier: dto.courier,
    });

    // Pick cheapest cost automatically
    let cheapest: number | null = null;

    const walk = (node: any) => {
      if (!node || typeof node !== 'object') return;

      if (Array.isArray(node)) {
        node.forEach(walk);
      } else {
        if ('cost' in node && typeof node.cost === 'number') {
          cheapest = cheapest === null ? node.cost : Math.min(cheapest, node.cost);
        }
        Object.values(node).forEach(walk);
      }
    };

    walk(response);

    return {
      cost: cheapest,
      options: response, // full detail for debugging or UI service choice
    };
  }
}
