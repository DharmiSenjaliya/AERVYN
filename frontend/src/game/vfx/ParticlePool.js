/**
 * AERVYN: Echoes of Time - Object-Pooled Particle Engine
 * Pre-allocates Float32Arrays and reuse indices to eliminate garbage collection
 * pauses and object allocation inside the 60fps render loop.
 */

export class ParticlePool {
  constructor(maxParticles = 500) {
    this.maxParticles = maxParticles;
    this.count = 0;

    // Interleaved attribute arrays
    this.positions = new Float32Array(maxParticles * 3);
    this.velocities = new Float32Array(maxParticles * 3);
    this.colors = new Float32Array(maxParticles * 3);
    this.lifetimes = new Float32Array(maxParticles); // remaining time in seconds
    this.maxLifetimes = new Float32Array(maxParticles);
    this.sizes = new Float32Array(maxParticles);
  }

  spawn(x, y, z, vx, vy, vz, r, g, b, lifetime, size) {
    let index = -1;

    // Locate expired slot or append if below capacity
    if (this.count < this.maxParticles) {
      index = this.count++;
    } else {
      for (let i = 0; i < this.maxParticles; i++) {
        if (this.lifetimes[i] <= 0) {
          index = i;
          break;
        }
      }
    }

    if (index === -1) return; // Pool full and all particles active

    // Set position
    this.positions[index * 3] = x;
    this.positions[index * 3 + 1] = y;
    this.positions[index * 3 + 2] = z;

    // Set velocity
    this.velocities[index * 3] = vx;
    this.velocities[index * 3 + 1] = vy;
    this.velocities[index * 3 + 2] = vz;

    // Set color
    this.colors[index * 3] = r;
    this.colors[index * 3 + 1] = g;
    this.colors[index * 3 + 2] = b;

    // Set lifetime and size
    this.lifetimes[index] = lifetime;
    this.maxLifetimes[index] = lifetime;
    this.sizes[index] = size;
  }

  update(delta, timeMultiplier = 1.0) {
    const dt = delta * timeMultiplier;
    for (let i = 0; i < this.count; i++) {
      if (this.lifetimes[i] <= 0) continue;

      this.lifetimes[i] -= dt;

      // Integrate velocity
      this.positions[i * 3] += this.velocities[i * 3] * dt;
      this.positions[i * 3 + 1] += this.velocities[i * 3 + 1] * dt;
      this.positions[i * 3 + 2] += this.velocities[i * 3 + 2] * dt;

      // Optional slight damping
      this.velocities[i * 3] *= 0.98;
      this.velocities[i * 3 + 1] *= 0.98;
      this.velocities[i * 3 + 2] *= 0.98;
    }
  }

  reset() {
    this.count = 0;
    this.lifetimes.fill(0);
  }
}

export default ParticlePool;
