import { useInView } from "../hooks/useInView.js";

/** Fade/slide-in wrapper; content is fully visible with reduced motion. */
export function Reveal({ as: Tag = "div", className = "", delay = 0, children, ...rest }) {
  const [ref, inView] = useInView({ rootMargin: "0px 0px -8% 0px", once: true });
  return (
    <Tag
      ref={ref}
      className={`r-reveal ${inView ? "is-visible" : ""} ${className}`}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
      {...rest}
    >
      {children}
    </Tag>
  );
}
