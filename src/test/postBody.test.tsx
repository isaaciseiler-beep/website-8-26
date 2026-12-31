import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import PostBody from "@/pages/writing/PostBody";
import { pictureAt } from "@/lib/posts";

const S3 = "https://substack-post-media.s3.amazonaws.com/public/images/a_10x10.jpeg";
const wrapped = `https://substackcdn.com/image/fetch/$s_!x!,w_1456,c_limit/${encodeURIComponent(S3)}`;

it("draws only the site's own elements, and nothing that can run", () => {
  const { container } = render(<PostBody html={`<h1>One</h1><p onclick="x()">Hi <a href="javascript:alert(1)">bad</a> <a href="https://a.test/">good</a><script>x()</script></p><p></p><div class="subscription-widget-wrap">Subscribe</div><iframe src="about:blank"></iframe><img src="x" onerror="x()">`} />);
  expect(container.querySelector("script, iframe, img, [onclick], h1")).toBeNull();
  expect([...container.querySelectorAll("a")].map(link => link.getAttribute("href"))).toEqual(["https://a.test/"]);
  expect(container.textContent).toBe("OneHi bad good");
});
it("doesn't show the cover twice, but keeps every other picture and its caption", () => {
  const html = `<figure><img src="${wrapped}"></figure><p>Words</p><figure><img src="${wrapped.replace("a_10", "b_10")}" width="10" height="5"><figcaption>Here</figcaption></figure>`;
  const { container } = render(<PostBody html={html} lead={S3} />);
  expect(container.querySelectorAll("img")).toHaveLength(1);
  expect(container.querySelector("figcaption")?.textContent).toBe("Here");
});
it("asks for a copy that fits, and leaves other addresses alone", () => {
  expect(pictureAt(wrapped).src).toBe(`https://substackcdn.com/image/fetch/w_1456,c_limit,f_auto,q_auto:good/${encodeURIComponent(S3)}`);
  expect(pictureAt("https://a.test/b.jpg")).toEqual({ src: "https://a.test/b.jpg" });
});
