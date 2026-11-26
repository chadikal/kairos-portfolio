import { BidiText } from './ui/bidi-text';

type ServiceCardProps = {
  number: string;
  title: string;
  description: string;
  code: string;
};
export function ServiceCard({
  number,
  title,
  description,
  code,
}: ServiceCardProps) {
  return (
    <article
      className="service-card surface-feedback"
      data-reveal
      data-reveal-kind="card"
    >
      <div className="service-topline">
        <bdi className="technical">{number}</bdi>
        <span className="service-symbol" aria-hidden="true" dir="ltr">
          {code}
        </span>
      </div>
      <h3>
        <BidiText>{title}</BidiText>
      </h3>
      <p>
        <BidiText>{description}</BidiText>
      </p>
    </article>
  );
}
