// Hero photo of the FUTA main gate. Two WebP sizes, the browser picks one.
// Source is a phone photo, so there is no point going above 577px wide.
export default function GateHero() {
  return (
    <picture className="gate">
      <source
        srcSet="/images/gate-360.webp"
        type="image/webp"
        media="(max-width: 560px)"
      />
      <img
        src="/images/gate-577.webp"
        alt="The main gate of the Federal University of Technology, Akure"
        width={577}
        height={368}
        fetchPriority="high"
        decoding="async"
      />
    </picture>
  );
}