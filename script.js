const fs = require('fs');

// ---- BigInt helpers ----
function absBig(n){ return n < 0n ? -n : n; }
function gcdBig(a, b){ a = absBig(a); b = absBig(b); while (b !== 0n){ const t = a % b; a = b; b = t; } return a; }

class Rational {
  constructor(num, den = 1n){
    this.num = BigInt(num);
    this.den = BigInt(den);
    this.normalize();
  }
  normalize(){
    if (this.den === 0n) throw new Error('Denominator is zero');
    if (this.den < 0n){ this.num = -this.num; this.den = -this.den; }
    const g = gcdBig(absBig(this.num), absBig(this.den));
    if (g > 1n){ this.num /= g; this.den /= g; }
  }
  add(r){
    const num = this.num * r.den + r.num * this.den;
    const den = this.den * r.den;
    return new Rational(num, den);
  }
  mul(r){
    const num = this.num * r.num;
    const den = this.den * r.den;
    return new Rational(num, den);
  }
  toBigInt(){
    // Expect numerator divisible by denominator (should be integer for our use)
    if (this.num % this.den !== 0n){
      // If not exact, still return rounded value (but mathematically it should be exact)
      return this.num / this.den;
    }
    return this.num / this.den;
  }
}

// ---- Parse big integer from arbitrary base (base up to 36 supported) ----
function parseBigIntFromBase(str, base){
  base = Number(base);
  if (!Number.isInteger(base) || base < 2 || base > 36) throw new Error('Unsupported base: ' + base);
  let s = String(str).trim().toLowerCase();
  let value = 0n;
  for (let ch of s){
    let digit;
    if (ch >= '0' && ch <= '9') digit = ch.charCodeAt(0) - 48;
    else if (ch >= 'a' && ch <= 'z') digit = ch.charCodeAt(0) - 97 + 10;
    else throw new Error('Invalid character ' + ch + ' in number');
    if (digit >= base) throw new Error(`Digit ${ch} >= base ${base}`);
    value = value * BigInt(base) + BigInt(digit);
  }
  return value;
}

// ---- Lagrange interpolation at x = 0 with exact rationals ----
function lagrangeAtZero(points){
  // points: array of [x: BigInt, y: BigInt]
  let result = new Rational(0n, 1n);
  for (let i = 0; i < points.length; i++){
    const xi = BigInt(points[i][0]);
    const yi = BigInt(points[i][1]);
    let term = new Rational(yi, 1n);
    for (let j = 0; j < points.length; j++){
      if (i === j) continue;
      const xj = BigInt(points[j][0]);
      const num = -xj;           // (0 - xj)
      const den = xi - xj;      // (xi - xj)
      term = term.mul(new Rational(num, den));
    }
    result = result.add(term);
  }
  return result.toBigInt();
}

// ---- Main program ----
function main(){
  const filename = process.argv[2] || 'testcase.json';
  if (!fs.existsSync(filename)){
    console.error('Input file not found:', filename);
    process.exit(1);
  }
  const raw = fs.readFileSync(filename, 'utf8');
  const data = JSON.parse(raw);
  const n = data.keys && data.keys.n;
  const k = data.keys && data.keys.k;
  if (!n || !k) { console.error('Invalid keys in JSON (need keys.n and keys.k)'); process.exit(1); }

  let points = [];
  for (const key of Object.keys(data)){
    if (key === 'keys') continue;
    const obj = data[key];
    const x = BigInt(key);
    const base = Number(obj.base);
    const yStr = obj.value;
    const y = parseBigIntFromBase(yStr, base);
    points.push([x, y]);
  }

  // Use only the first k points (as assignment says)
  points = points.slice(0, k);
  if (points.length < k) { console.error('Not enough points: expected', k, 'got', points.length); process.exit(1); }

  const secret = lagrangeAtZero(points);
  console.log('Secret (C) =', secret.toString());
}

main();