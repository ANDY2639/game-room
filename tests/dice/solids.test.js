import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Quaternion, Vector3 } from 'three';
import { KINDS, faceLabel } from '../../www/games/dice/src/kinds.js';
import { getSolid, readValue, turnToShow, uprightTurn } from '../../www/games/dice/src/solids.js';

const range = (count, step = 1) => Array.from({ length: count }, (_, index) => (index + 1) * step);
const VALUES = { d4: range(4), d6: range(6), d8: range(8), d10: range(10), d12: range(12), d20: range(20), d100: range(10, 10) };
const UP = new Vector3(0, 1, 0);

describe('dice kinds', () => {
  it('are the seven of the design, in order', () => {
    assert.deepEqual(KINDS.map(({ name }) => name), ['D4', 'D6', 'D8', 'D10', 'D12', 'D20', 'D100']);
  });

  it('write tens on a D100, with 00 for one hundred', () => {
    assert.deepEqual(VALUES.d100.map((value) => faceLabel(value)), ['10', '20', '30', '40', '50', '60', '70', '80', '90', '00']);
    assert.equal(faceLabel(10), '10');
  });
});

for (const { id } of KINDS) {
  describe(`solid of a ${id}`, () => {
    const solid = getSolid(id);

    it('has every value exactly once', () => {
      assert.deepEqual(solid.faces.map(({ value }) => value).sort((a, b) => a - b), VALUES[id]);
    });

    it('is closed and convex, with flat faces that look outwards', () => {
      const corners = solid.faces.reduce((total, face) => total + face.corners.length, 0);
      assert.equal(solid.vertices.length - corners / 2 + solid.faces.length, 2); // Euler
      for (const { normal, center, corners: face } of solid.faces) {
        assert.ok(normal.dot(center) > 0);
        for (const vertex of solid.vertices) assert.ok(normal.dot(vertex) <= normal.dot(center) + 1e-6);
        for (const index of face) assert.ok(Math.abs(normal.dot(solid.vertices[index]) - normal.dot(center)) < 1e-6);
      }
    });

    it('lists the corners of each face counterclockwise seen from outside', () => {
      for (const { normal, corners } of solid.faces) {
        const [first, second, third] = corners.map((index) => solid.vertices[index]);
        assert.ok(second.clone().sub(first).cross(third.clone().sub(second)).dot(normal) > 0);
      }
    });

    it('reads each value when the die lies showing it, however it is turned', () => {
      for (const { value } of solid.faces) {
        for (const angle of [0, 1, 2.5, 4]) {
          const orientation = new Quaternion().setFromAxisAngle(UP, angle).multiply(turnToShow(id, value));
          const reading = readValue(id, orientation);
          assert.equal(reading.value, value);
          assert.ok(reading.tilt < 1e-3);
        }
      }
    });

    it('tells how far it is from lying flat', () => {
      const leaning = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.2).multiply(turnToShow(id, VALUES[id][0]));
      assert.ok(Math.abs(readValue(id, leaning).tilt - 0.2) < 1e-6);
    });

    it('can be turned in place until its number reads the right way up', () => {
      for (const { value } of solid.faces) {
        const orientation = new Quaternion().setFromAxisAngle(UP, 2).multiply(turnToShow(id, value));
        const straight = new Quaternion().setFromAxisAngle(UP, uprightTurn(id, orientation)).multiply(orientation);
        assert.equal(readValue(id, straight).value, value);
        assert.ok(Math.abs(uprightTurn(id, straight)) < 1e-6);
      }
    });
  });
}

describe('opposite faces', () => {
  const oppositeSums = (id) => {
    const { faces } = getSolid(id);
    return new Set(faces.map((face) => face.value + faces.find(({ normal }) => normal.dot(face.normal) < -0.999).value));
  };

  it('add up to seven on a D6', () => assert.deepEqual([...oppositeSums('d6')], [7]));
  it('add up to the same number on every other kind that has them', () => {
    assert.deepEqual(['d8', 'd10', 'd12', 'd20', 'd100'].map((id) => [...oppositeSums(id)]), [[9], [11], [13], [21], [110]]);
  });
});

describe('a D4', () => {
  it('writes its result beside the corner that points up, on the three faces in view', () => {
    const { faces, vertices } = getSolid('d4');
    for (const { value, normal } of faces) {
      const top = vertices.findIndex((vertex) => vertex.dot(normal) < 0);
      const inView = faces.filter((face) => face.value !== value);
      assert.equal(inView.length, 3);
      for (const face of inView) assert.equal(face.cornerValues[face.corners.indexOf(top)], value);
    }
  });
});
