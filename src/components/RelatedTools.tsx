import { getRelatedTools, getCategory } from "../data/tools";
import { appUrl } from "../lib/paths";
import { Icon } from "./Icons";

interface RelatedToolsProps {
  toolId: string;
}

export function RelatedTools({ toolId }: RelatedToolsProps) {
  const related = getRelatedTools(toolId);
  if (related.length === 0) return null;
  return (
    <section className="related-section" aria-labelledby="related-tools-title">
      <div className="section-heading">
        <h2 id="related-tools-title">Related tools</h2>
        <a className="text-link" href={appUrl("/tools/")}>
          View all tools <Icon name="arrowRight" size={16} />
        </a>
      </div>
      <div className="tool-grid">
        {related.map((tool) => (
          <article key={tool.id} className="tool-card">
            <div className="tool-card-top">
              <span className="category-label">
                <Icon name={tool.icon} size={15} />{" "}
                {getCategory(tool.category).shortName}
              </span>
              <span className="badge badge-ready">Ready</span>
            </div>
            <h3>{tool.name}</h3>
            <p>{tool.shortDescription}</p>
            <div className="tool-card-footer">
              <span className="lib-tag">{tool.library}</span>
              <a className="btn btn-primary" href={appUrl(tool.href)}>
                Open tool
              </a>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
