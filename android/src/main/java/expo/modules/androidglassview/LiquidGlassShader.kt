/*
 * Ported from src/glassPassShader.ts in arya3d/liquid-glass-webgpu
 * (https://github.com/arya3d/liquid-glass-webgpu), Copyright (c) 2026 arya3d,
 * released under the MIT License. See THIRD_PARTY_NOTICES.md.
 *
 * Changes from upstream: WGSL fragment shader translated to AGSL for
 * RenderEffect.createRuntimeShaderEffect; the page texture is the view's backdrop (`content`),
 * sampled in the view's own pixel coordinates; the glass fills the view (its half size comes from
 * the view's size); the rounded box has a superellipse corner per corner (`cornerExtent`,
 * `cornerPower`, see GlassShape), so it can draw iOS's continuous corners; the look values are
 * uniforms with the upstream values as defaults; the second (mask) output is dropped; a press
 * highlight is added (`press`, `touch`: the white wash and finger glow of Kyant's
 * InteractiveHighlight, Apache 2.0); an `opacity` uniform fades the glass in (the tab bar's
 * droplet); `maskSharpness`, `ringSharpness` and `ringStrength` set the edge and the rim ring
 * (upstream constants 32, 16 and 1); `bendSplit` scales the red/blue bend difference; `gain` brightens the backdrop, `saturation` scales its colour, `ringWidth` / `ringFalloff` shape the rim, `lensMirror` turns the lens over vertically at the rim, `lift` brightens the glass evenly, `lensCurve` replaces the upstream lens ramp constant (0.25) for the vertical bend, `lensXRatio` narrows the horizontal one and `tintR/G/B/A` mix a surface colour over the refracted backdrop (the glass styles);
 * an `origin` uniform places the glass inside a larger node (the capture path's
 * sampling margin).
 */
package expo.modules.androidglassview

/**
 * The glass of arya3d/liquid-glass-webgpu, as an AGSL backdrop effect.
 *
 * Positions are in "glass space": pixels relative to the view's centre, divided by the view's
 * height (so the height spans -0.5..0.5). For every pixel it takes the signed distance to the
 * rounded box, bends the backdrop like a lens (edges sample towards the centre, so it never reads
 * outside the view), splits red and blue near the rim, and adds Fresnel, an edge ring, a specular
 * highlight and a rim glow.
 */
internal object LiquidGlassShader {

  /** Upstream GLASS_LOOK values. */
  val DEFAULTS: Map<String, Float> = mapOf(
    "lensRefraction" to 0.3f,
    "sharp" to 0.5f,
    "f0" to 0.04f,
    "dispersion" to 0.008f,
    "specPower" to 32.0f,
    "edgeHighlight" to 2.0f,
    "rimStrength" to 0.15f,
    "fresnelAmount" to 0.3f,
    // Not upstream: fades the whole glass in (1 = upstream look).
    "opacity" to 1f,
    // Not upstream: the glass surface, mixed over the refracted backdrop (alpha 0 = none). Mixing
    // towards a colour is what makes the glass adapt like iOS: near white over light content,
    // grey over dark content.
    "tintR" to 1f,
    "tintG" to 1f,
    "tintB" to 1f,
    "tintA" to 0f,
    // Not upstream: multiplies the refracted backdrop's brightness before the tint. Light content
    // goes white, dark content barely changes (iOS clear glass over a bright sky).
    "gain" to 1f,
    // Not upstream: scales how differently red and blue bend (upstream 0.98 / 1.02 = 1).
    "bendSplit" to 1f,
    // Not upstream: the rim. Upstream values give a ~10px bright ring; iOS shows a hairline.
    "maskSharpness" to 32f,
    "ringSharpness" to 16f,
    "ringStrength" to 1f,
    // Not upstream: colour saturation of the refracted backdrop (1 = unchanged). iOS's light
    // regular glass boosts it (~1.4) so the frosted surface keeps some of the colour behind it.
    "saturation" to 1f,
    // Not upstream: a rim of fixed width (in glass heights; 0 = the upstream one-pixel ring),
    // so a wider rim does not get dimmer. iOS draws ~1pt.
    "ringWidth" to 0f,
    // Not upstream: the rim's width in pixels; when set it replaces `ringWidth`, so the rim is
    // the same hairline on every shape and size (iOS: ~0.7pt on a button and on a card).
    "ringPixels" to 0f,
    // Not upstream: how much the rim fades from the top edge to the bottom one (0 = even). iOS
    // lights its glass from above, so the bottom rim is dimmer.
    "ringFalloff" to 0f,
    // Not upstream: how far the lens turns over at the rim (0 = upstream: the rim samples the
    // centre; 1 = the rim samples the mirrored opposite side). iOS's glass reflects what lies
    // across it near the edges, most visibly in the clear style.
    "lensMirror" to 0f,
    // Not upstream: a constant brightening of the glass (0..1). iOS's clear glass lifts what is
    // behind it by about 7.6%, the same amount over dark and light content.
    "lift" to 0f,
    // Not upstream (a constant there, 0.25): how the lens ramps from the rim inwards. Lower is
    // steeper (the bend happens right at the rim); 1 ramps evenly across the band, as iOS does.
    "lensCurve" to 0.25f,
    // Not upstream: the horizontal bend's band as a fraction of lensRefraction (1 = the same).
    // A wide band bends the rounded ends into a swirl; iOS keeps them straight.
    "lensXRatio" to 1f,
    // Not upstream: transparent outside the glass (the merged glass of a container).
    "masked" to 0f,
    // The merged glass's shape count and spacing (px); its container always sets them.
    "shapeCount" to 0f,
    "spacing" to 0f,
    // Not upstream: with `masked`, a drop shadow outside the glass: opacity, blur sigma (px) and
    // downward offset (px). 0 opacity = none.
    "shadowOpacity" to 0f,
    "shadowRadius" to 1f,
    "shadowOffset" to 0f,
  )

  private const val HEAD = """
    uniform shader content;
    uniform float2 size;
    // The glass's top-left inside the node the effect runs on: 0 on the platform path, the
    // sampling margin on the capture path.
    uniform float2 origin;

    uniform float lensRefraction;
    uniform float sharp;
    uniform float f0;
    uniform float dispersion;
    uniform float specPower;
    uniform float edgeHighlight;
    uniform float rimStrength;
    uniform float fresnelAmount;
    uniform float opacity;
    uniform float tintR;
    uniform float tintG;
    uniform float tintB;
    uniform float tintA;
    uniform float gain;
    uniform float bendSplit;
    uniform float maskSharpness;
    uniform float ringSharpness;
    uniform float ringStrength;
    uniform float saturation;
    uniform float ringWidth;
    uniform float ringPixels;
    uniform float ringFalloff;
    uniform float lensMirror;
    uniform float lift;
    uniform float lensCurve;
    uniform float lensXRatio;
    // 1: transparent outside the glass, the glass premultiplied (drawn over the backdrop instead of
    // passing it through), for the merged glass whose effect covers more than its shapes.
    uniform float masked;
    // With masked: the drop shadow outside the glass (opacity, sigma px, offset px).
    uniform float shadowOpacity;
    uniform float shadowRadius;
    uniform float shadowOffset;

    // Pressable glass: 0..1 press progress and the finger position in view pixels.
    uniform float press;
    uniform float2 touch;

    const float FACE_ON_SPREAD_CUT = 0.909;
    const float RIM_POWER = 3.0;
    const float SPECULAR_ON_RING = 0.5;
    const float3 VIEW_DIRECTION = float3(0.0, 0.0, 1.0);
    const float3 KEY_LIGHT = float3(0.3, -0.5, 1.0);

    half4 samplePage(float2 position) {
      return content.eval(position * size.y + size * 0.5 + origin);
    }

    // A superellipse corner box around (0, 0): |u|^n + |v|^n = e^n at the corners, divided by the
    // length of its gradient so it stays a distance (the rim ring and lens band keep their width
    // around the corner).
    float cornerBox(float2 pt, float2 halfSize, float e, float n) {
      float2 q = abs(pt) - halfSize + e;
      // Along the straight edges, inside, and at circular or square corners: the plain rounded box.
      if (q.x <= 0.0 || q.y <= 0.0 || e <= 0.0 || n == 2.0) {
        return length(max(q, float2(0.0))) + min(max(q.x, q.y), 0.0) - e;
      }
      // Scaled by the larger component so pow() stays in range.
      float m = max(q.x, q.y);
      float2 a = q / m;
      float f = m * pow(pow(a.x, n) + pow(a.y, n), 1.0 / n);
      float2 g = float2(pow(q.x / f, n - 1.0), pow(q.y / f, n - 1.0));
      return (f - e) / length(g);
    }

"""

  private const val SINGLE_SHAPE = """
    // One rounded box filling the view, with its own corner per quadrant (tl, tr, br, bl): px
    // from each edge to the corner's centre, and the superellipse exponent (2 = circular). See
    // GlassShape.
    uniform float4 cornerExtent;
    uniform float4 cornerPower;

    // The glass's signed distance at [position], and its frame: the centre the lens bends around
    // (xy) and its half height (z), in glass space.
    float glassField(float2 position, out float3 frame) {
      frame = float3(0.0, 0.0, 0.5);
      float4 extents = cornerExtent / size.y;
      float e;
      float n;
      if (position.x < 0.0) {
        e = position.y < 0.0 ? extents.x : extents.w;
        n = position.y < 0.0 ? cornerPower.x : cornerPower.w;
      } else {
        e = position.y < 0.0 ? extents.y : extents.z;
        n = position.y < 0.0 ? cornerPower.y : cornerPower.z;
      }
      return cornerBox(position, size * 0.5 / size.y, e, n);
    }

    float glassEdgeDistance(float2 position) {
      float3 frame;
      return glassField(position, frame);
    }

"""

  private const val MERGED_SHAPE = """
    // Up to MAX_SHAPES rounded boxes in the view, joined by a smooth union (iOS's
    // GlassEffectContainer): px centre x, centre y, half width, half height; corner extent (px)
    // and exponent (one corner for all four of a shape).
    uniform float4 shapeRects[8];
    uniform float4 shapeCorners[8];
    uniform float shapeCount;
    // px: shapes closer than this melt together.
    uniform float spacing;

    // The union's signed distance at [position] and the frame of the shape(s) there: the lens
    // bends around the nearest shape's centre, blending between shapes where they melt together.
    //
    // Fitted to UIGlassContainerEffect (iOS 26, measured at several spacings, gaps and sizes): two
    // shapes join exactly when their gap is under spacing / 2, as an X at that gap and a narrowing
    // neck below it. A smooth minimum does this: min(a, b) - K(|a - b|), K(0) = spacing / 4 (where
    // they join, and the neck between facing shapes), falling to 0 at a reach w that shrinks
    // against the shapes' size as the spacing grows (iOS is scale-invariant: the same picture at
    // half the size with half the spacing). K is a cubic that starts with slope 1/2, which cancels
    // the kink of min(), and ends flat, so the surface has no crease for the lens and highlights
    // to catch. Each point joins its two nearest shapes.
    float glassField(float2 position, out float3 frame) {
      float d1 = 1.0e5;
      float d2 = 1.0e5;
      float4 b1 = float4(0.0);
      float4 b2 = float4(0.0);
      float2 k1 = float2(0.0, 2.0);
      float2 k2 = float2(0.0, 2.0);
      for (int i = 0; i < 8; i++) {
        if (float(i) >= shapeCount) break;
        float4 rect = shapeRects[i];
        float4 box = float4((rect.xy - size * 0.5) / size.y, rect.zw / size.y);
        float2 corner = float2(shapeCorners[i].x / size.y, shapeCorners[i].y);
        float di = cornerBox(position - box.xy, box.zw, corner.x, corner.y);
        if (di < d1) {
          d2 = d1; b2 = b1; k2 = k1;
          d1 = di; b1 = box; k1 = corner;
        } else if (di < d2) {
          d2 = di; b2 = box; k2 = corner;
        }
      }
      float3 f1 = float3(b1.xy, b1.w);
      float sp = spacing / size.y;
      if (sp <= 0.0 || d2 - d1 >= sp) {
        frame = f1;
        return d1;
      }
      // Under 0.75 × spacing the cubic turns concave at the middle and the neck between facing
      // shapes dips there (a W instead of one arc); 0.8 keeps it a single arc.
      float reach = sp * clamp(1.04 - 0.273 * sp / min(min(b1.z, b1.w), min(b2.z, b2.w)), 0.8, 1.0);
      float u = (d2 - d1) / reach;
      if (u >= 1.0) {
        frame = f1;
        return d1;
      }
      float c = 0.25 * sp;
      float fall = (2.0 * u - 3.0) * u * u + 1.0;
      float bend = ((u - 2.0) * u + 1.0) * u;
      float d = d1 - (c * fall - 0.5 * reach * bend);
      frame = mix(f1, float3(b2.xy, b2.w), 0.5 * fall);

      // The smooth minimum is not a distance: across a neck it stays close to 0, and the rim,
      // the lens band and the edge, which read the distance, would spread over the whole neck.
      // Divided by its gradient's length it is one again (0 stays 0: the outline is unchanged).
      float slope = (c * (6.0 * u * u - 6.0 * u) - 0.5 * reach * (3.0 * u * u - 4.0 * u + 1.0)) / reach;
      float2 ex = float2(0.5 / size.y, 0.0);
      float2 ey = float2(0.0, 0.5 / size.y);
      float2 p1 = position - b1.xy;
      float2 p2 = position - b2.xy;
      float2 g1 = float2(
        cornerBox(p1 + ex, b1.zw, k1.x, k1.y) - cornerBox(p1 - ex, b1.zw, k1.x, k1.y),
        cornerBox(p1 + ey, b1.zw, k1.x, k1.y) - cornerBox(p1 - ey, b1.zw, k1.x, k1.y));
      float2 g2 = float2(
        cornerBox(p2 + ex, b2.zw, k2.x, k2.y) - cornerBox(p2 - ex, b2.zw, k2.x, k2.y),
        cornerBox(p2 + ey, b2.zw, k2.x, k2.y) - cornerBox(p2 - ey, b2.zw, k2.x, k2.y));
      float2 gradient = (g1 * (1.0 + slope) - g2 * slope) * (0.5 * size.y);
      float inside = d / max(length(gradient), 0.2);
      // Outside, a few px past the edge, the raw value is the better distance (the drop shadow
      // reads it): along the bisector the gradient shrinks and the divided value runs away.
      return mix(inside, d, smoothstep(0.0, 4.0 / size.y, d));
    }

    float glassEdgeDistance(float2 position) {
      float3 frame;
      return glassField(position, frame);
    }

"""

  private const val BODY = """    float coverage(float edgeDistance, float sharpness) {
      return clamp(-edgeDistance / sharp * sharpness, 0.0, 1.0);
    }

    float lensBend(float edgeDistance) {
      const float QUARTER_TURN = 1.57;
      float depth = clamp(-edgeDistance / lensRefraction, 0.0, 1.0);
      return pow(depth, lensCurve) * QUARTER_TURN;
    }

    // The horizontal bend: the upstream lens over a band of lensRefraction × lensXRatio.
    float lensBendX(float edgeDistance) {
      const float FLAT_TOP_POWER = 0.25;
      const float QUARTER_TURN = 1.57;
      float depth = clamp(-edgeDistance / (lensRefraction * lensXRatio), 0.0, 1.0);
      return pow(depth, FLAT_TOP_POWER) * QUARTER_TURN;
    }

    float3 surfaceNormal(float2 position) {
      const float2 PROBE_X = float2(0.001, 0.0);
      const float2 PROBE_Y = float2(0.0, 0.001);
      float slopeX = glassEdgeDistance(position + PROBE_X) - glassEdgeDistance(position - PROBE_X);
      float slopeY = glassEdgeDistance(position + PROBE_Y) - glassEdgeDistance(position - PROBE_Y);
      return normalize(float3(slopeX, slopeY, 1.0));
    }

    float schlickFresnel(float facingViewer) {
      float grazing = 1.0 - facingViewer;
      return f0 + (1.0 - f0) * pow(grazing, 5.0);
    }

    float colourSpread(float facingViewer) {
      return dispersion * (1.0 - facingViewer * FACE_ON_SPREAD_CUT);
    }

    // Upstream sin(bend) for x; for y turned over by lensMirror (1 at the centre, -lensMirror at
    // the rim). Only y turns over: iOS reflects across the glass's height (like a cylinder), and
    // turning both axes swirls the content at the rounded ends.
    float2 lensScale(float2 bend) {
      return float2(sin(bend.x), sin(bend.y) * (1.0 + lensMirror) - lensMirror);
    }

    // [rel]: the position relative to the lens centre [center] (both in glass space).
    half4 refractPage(float2 rel, float2 center, float2 bend, float spread) {
      float RED_BEND = 1.0 - 0.02 * bendSplit;
      float BLUE_BEND = 1.0 + 0.02 * bendSplit;
      float2 bentLookup = rel * lensScale(bend);
      float2 channelOffset = bentLookup * spread;
      float2 redLookup = (rel - channelOffset) * lensScale(bend * RED_BEND);
      float2 blueLookup = (rel + channelOffset) * lensScale(bend * BLUE_BEND);
      return half4(
        samplePage(center + redLookup).r,
        samplePage(center + bentLookup).g,
        samplePage(center + blueLookup).b,
        1.0
      );
    }

    // [edgeDistance] in glass heights (see `unit` in main).
    float ringWidthIn(float unit) {
      return ringPixels > 0.0 ? ringPixels / (size.y * unit) : ringWidth;
    }

    float edgeRing(float edgeDistance, float unit) {
      float band = ringWidthIn(unit);
      if (band > 0.0) {
        // A band just inside the edge, peaking at the edge and fading inwards.
        return clamp(1.0 + edgeDistance / band, 0.0, 1.0) * step(edgeDistance, 0.0);
      }
      float onePixel = 1.0 / (size.y * unit);
      return coverage(edgeDistance - onePixel, ringSharpness) - coverage(edgeDistance, ringSharpness);
    }

    float specular(float3 normal) {
      float3 lightDirection = normalize(KEY_LIGHT);
      float3 halfway = normalize(lightDirection + VIEW_DIRECTION);
      return pow(max(dot(normal, halfway), 0.0), specPower);
    }

    // Under masked glass: the glass's shape, moved down and blurred (a Gaussian edge, by the
    // logistic approximation of its integral). Measured on iOS 26's regular glass.
    half4 dropShadow(float2 position) {
      if (shadowOpacity <= 0.0) return half4(0.0);
      float d = glassEdgeDistance(position - float2(0.0, shadowOffset / size.y)) * size.y;
      return half4(0.0, 0.0, 0.0, shadowOpacity / (1.0 + exp(1.702 * d / shadowRadius)));
    }

    half4 main(float2 coord) {
      float2 position = (coord - origin - size * 0.5) / size.y;
      float3 frame;
      float edgeDistance = glassField(position, frame);
      float2 center = frame.xy;
      float2 rel = position - center;
      // The style's edge and rim are set in heights of the glass they are on (the view, or in a
      // container the shape there); the lens band is an absolute width (lensRefraction).
      float unit = 2.0 * frame.z;
      float edgeUnits = edgeDistance / unit;
      float glassCoverage = coverage(edgeUnits, maskSharpness);
      if (glassCoverage <= 0.0) {
        return masked > 0.5 ? dropShadow(position) : content.eval(coord);
      }

      // Deep inside the glass the lens is flat (full bend), the surface faces the viewer (the
      // fresnel term is f0, the rim 0), the edge ring is 0 and the glass is opaque, so one sample
      // and no surface normal do what the rest does; the colour spread there is a fraction of a
      // pixel. Most of a large glass is interior.
      float2 innerScale = lensScale(float2(1.57));
      float ringBand = ringWidthIn(unit) > 0.0 ? ringWidthIn(unit) : sharp / ringSharpness;
      if (edgeDistance < -max(lensRefraction, ringBand * unit) && glassCoverage >= 1.0 && opacity >= 1.0) {
        float3 inner = float3(samplePage(center + rel * innerScale).rgb);
        float innerLuma = dot(inner, float3(0.2126, 0.7152, 0.0722));
        inner = clamp(mix(float3(innerLuma), inner, saturation), 0.0, 1.0);
        float3 innerSurface = mix(min(inner * gain, float3(1.0)), float3(tintR, tintG, tintB), tintA);
        float3 innerLit = innerSurface + lift;
        if (press > 0.0) {
          float glowRadius = min(size.x, size.y) * 1.5;
          float glow = smoothstep(glowRadius, glowRadius * 0.5, distance(coord - origin, clamp(touch, float2(0.0), size)));
          innerLit += press * (0.08 + 0.15 * glow);
        }
        return half4(half3(innerLit * (1.0 + f0 * fresnelAmount)), 1.0);
      }

      float3 normal = surfaceNormal(position);
      float facingViewer = max(dot(normal, VIEW_DIRECTION), 0.0);
      float fresnel = schlickFresnel(facingViewer);

      float2 bend = lensXRatio == 1.0
          ? float2(lensBend(edgeDistance))
          : float2(lensBendX(edgeDistance), lensBend(edgeDistance));
      half4 refracted = refractPage(rel, center, bend, colourSpread(facingViewer));

      float ring = edgeRing(edgeUnits, unit) * (1.0 - ringFalloff * clamp(rel.y / (2.0 * frame.z) + 0.5, 0.0, 1.0));
      float edgeLight = ring * ringStrength * (1.0 + fresnel * edgeHighlight);
      float shine = specular(normal) * ring * SPECULAR_ON_RING;
      float rim = pow(1.0 - facingViewer, RIM_POWER) * glassCoverage * rimStrength;

      float3 backdrop = float3(refracted.rgb);
      float luma = dot(backdrop, float3(0.2126, 0.7152, 0.0722));
      backdrop = clamp(mix(float3(luma), backdrop, saturation), 0.0, 1.0);
      float3 surface = mix(min(backdrop * gain, float3(1.0)), float3(tintR, tintG, tintB), tintA);
      float3 lit = surface + lift + edgeLight + shine + rim;

      // InteractiveHighlight: an 8% white wash plus a 15% glow around the finger, added (Plus).
      if (press > 0.0) {
        float glowRadius = min(size.x, size.y) * 1.5;
        float glow = smoothstep(glowRadius, glowRadius * 0.5, distance(coord - origin, clamp(touch, float2(0.0), size)));
        lit += press * (0.08 + 0.15 * glow) * glassCoverage;
      }
      half4 glass = half4(half3(lit * (1.0 + fresnel * fresnelAmount)), 1.0);

      float glassOpacity = smoothstep(0.0, 1.0, glassCoverage) * opacity;
      if (masked > 0.5) return glass * half(glassOpacity) + dropShadow(position) * half(1.0 - glassOpacity);
      return mix(content.eval(coord), glass, half(glassOpacity));
    }
"""

  /** The glass: one rounded box filling the view. */
  const val SOURCE = HEAD + SINGLE_SHAPE + BODY

  /** The merged glass of a container: up to [MAX_SHAPES] boxes joined by a smooth union. */
  const val MERGED_SOURCE = HEAD + MERGED_SHAPE + BODY

  /** The merged shader's array size. */
  const val MAX_SHAPES = 8
}
