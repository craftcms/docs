# Routing Rules

Craft Cloud allows you to define any number of custom [redirect](#redirects) and [rewrite](#rewrites) rules via your [`craft-cloud.yaml` config file](config.md).

Both features use the flexible [`URLPattern` API](https://developer.mozilla.org/en-US/docs/Web/API/URLPattern/exec) to match request URLs. These rules are evaluated on our gateway, _before_ we pass the request to your Craft application.

```yml
php-version: '8.5'

# ...

redirects:
  - pattern:
      hostname: 'promo-domain.com'
    destination: 'https://main-domain.com/promo'
    status: 301

rewrites:
  - pattern:
      hostname: 'delivery.main-domain.com'
    destination: '{assetBaseUrl}/{request.uri}'
```

## Patterns and Destinations

Every rule has a `pattern` that decides which requests it matches, and a `destination` that builds the URL to send them to.

### Patterns

Each rule’s `pattern` can be a string or an object; either way, it is passed verbatim to the [`new URLPattern(input)` constructor](https://developer.mozilla.org/en-US/docs/Web/API/URLPattern/URLPattern). In effect, you can match based on [parts of a URL](https://developer.mozilla.org/en-US/docs/Web/API/URLPattern/URLPattern#input), without using complex regular expressions.

A pattern (or each of its components) can be a simple string, or include [wildcards and capture groups](https://developer.mozilla.org/en-US/docs/Web/API/URL_Pattern_API#concepts_and_usage).

### Destinations

The `destination` is a pseudo-template used to build a complete URL. It can be a static string or contain substitute information about the original request (`request`) or pattern (`matches`). Additionally, these variables are available to simplify constructing URLs to other Craft Cloud resources:

- `cdnBaseUrl` — The Craft Cloud CDN domain, plus the requested environment’s identifier.  
  <small>Example: `https://cdn.craft.cloud/4eca7d1f-8976-45e9-89fb-6b2e864d9407/`</small>
- `assetBaseUrl` —  Same as above, but pointing to the `assets/` subdirectory of the requested environment.  
  <small>Example: `https://cdn.craft.cloud/4eca7d1f-8976-45e9-89fb-6b2e864d9407/assets/`</small>
- `artifactBaseUrl` — The full URL to the current build’s [artifacts](builds.md) directory.  
  <small>Example: `https://cdn.craft.cloud/4eca7d1f-8976-45e9-89fb-6b2e864d9407/builds/current/artifacts/`</small>

The `matches` object is the return value of [`URLPattern.exec()`](https://developer.mozilla.org/en-US/docs/Web/API/URLPattern/exec#return_value) for the requested URL. It contains all URL components with any captured groups from the supplied `pattern`.

The `request` object contains these properties:

- `url` — A [URL](https://developer.mozilla.org/en-US/docs/Web/API/URL) object wrapping the original request’s full URL.
- `uri` — Shorthand for everything after the origin in the original request, and similar to `$_SERVER['REQUEST_URI']` in PHP. It is equivalent to `{request.url.pathname}{request.url.search}{request.url.hash}`.
- `method` — The request’s [HTTP verb](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods).
- `headers` — A map of request header names (case-insensitive) and values.

Rewrite rules’ [request header templates](#headers) use the same syntax, with a few extra variables.

Put keys that contain dots in brackets. For example, a header template reads the `app.id` cookie with `{request.cookies["app.id"]}`.

To output a literal brace, escape it as `\{` or `\}`. In double-quoted YAML strings, write `\\{` and `\\}` instead.

## Redirects

Redirection rules live in your `craft-cloud.yaml` file, under a `redirects` key:

```yml
php-version: '8.5'

# ...

redirects:
  - pattern:
      hostname: 'legacy-domain.com'
    destination: 'https://new-domain.com/{request.uri}'
    status: 301
```

### HTTP Status Codes

An optional `status` key in each rule determines what [HTTP status code](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status) is sent with the redirection. If none is specified, we default to [302 Found](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/302) for a “temporary” redirection.

Use [301 Moved Permanently](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/301) with caution! Some infrastructure and tools aggressively cache 301 responses, or completely replace records with the new URL, meaning it can be difficult or impossible to undo.

### Examples

A common problem solved with HTTP servers (or PHP itself) is normalization of “www” or “non-www” URLs.

```yml
redirects:
  - pattern:
      hostname: 'www.mydomain.com'
    destination: 'https://mydomain.com/{request.uri}'
```

The opposite is also possible:

```yml
redirects:
  - pattern:
      hostname: 'mydomain.com'
    destination: 'https://www.mydomain.com/{request.uri}'
```

For these rules to work, you must have both [domains](domains.md) pointed to the same Craft Cloud environment. Wildcards and/or regular expressions (including [negative lookaheads](https://www.regular-expressions.info/lookaround.html)) are required to create generic rules that match any domain.

Enforcing (or trimming) trailing slashes is another common normalization—Craft even has a config setting ([`addTrailingSlashesToUrls`](/docs/5.x/reference/config/general.html#addtrailingslashestourls)) that handles it at the application level. An equivalent rule would look like this:

```yml
redirects:
  - pattern:
      pathname: '/:noSlashes+'
    destination: '/{matches.pathname.groups.noSlashes}/'
    status: 301
```

While this pattern appears to have only a single path segment, the `+` [modifies the capture group](https://developer.mozilla.org/en-US/docs/Web/API/URL_Pattern_API#group_modifiers), allowing it to repeat one or more times. Effectively this rule captures _all_ path segments, regardless of depth—from `/top-level` to `/a/deeply/nested/page`. The destination template simply appends a slash to that template.

::: tip
When the parsed `destination` begins with a slash (a _root-relative_ path), Craft Cloud uses the original request’s hostname and protocol as the base.
:::

To force all traffic to use a [custom domain](domains.md#adding-a-domain) (instead of your always-on [preview domain](domains.md#preview-domains)), you would use a `hostname`-only rule, like this:

```yaml
redirects:
  - pattern:
      hostname: 'my-project-my-environment-c2b74631.preview.craft.cloud'
    destination: 'https://mydomain.com/{request.uri}'
```

## Rewrites

Unlike a [redirect](#redirects), URL rewrites are used to create virtual resources at our gateway—effectively giving you a configurable proxy. This means that when a matching URL is requested, the corresponding origin’s response is sent back, verbatim, without an initial 300-level response.

Rules use the same [patterns and destinations](#patterns-and-destinations) as redirects, and are created under a `rewrites` key in your `craft-cloud.yaml` config file.

::: tip
Using rewrites, you can avoid referencing `cdn.craft.cloud` or updating templates to use [`cloud.artifactUrl`](builds.md#artifact-urls)–any CDN requests can be served directly from your custom domain.
:::

### Examples

You can emulate a local asset filesystem by rewriting a path to our CDN:

```yml
rewrites:
  - pattern:
      pathname: '/uploads/:assetPath+'
    destination: '{assetBaseUrl}/{matches.pathname.groups.assetPath}{request.url.search}'
```

Similarly, you can serve user uploads from a secondary domain or subdomain:

```yml
rewrites:
  - pattern:
      hostname: 'cdn.mydomain.com'
    destination: '{assetBaseUrl}/{request.uri}'
```

With this strategy, your files are still stored on (and available from) our CDN—all we’ve done is create an alias for the canonical CDN URL. Craft continues to generate canonical URLs for assets to ensure that they resolve, independent of rewrite configuration, unless you [explicitly set a custom URL](assets.md#custom-urls).

[Build artifacts](/knowledge-base/cloud-builds) (including static files from your web root) can also be proxied:

```yml
rewrites:
  - pattern:
      pathname: '/(favicon.ico|.well-known|dist)/*?'
    destination: '{artifactBaseUrl}/{request.uri}'
```

### Custom Headers <Since ver="2.16.0" repo="craftcms/cloud-extension-yii2" product="Cloud extension" description="The ability to set custom headers in rewrite rules was added in {product} {ver}." :use-changelog="false" />

You can set arbitrary HTTP headers on any rewritten response by including a key-value map under a `headers` key:

```yml
rewrites:
  - pattern:
      pathname: '/dist/js/*'
    destination: '{artifactBaseUrl}/{request.uri}'
    headers:
      Access-Control-Allow-Origin: 'https://mydomain.com'
```

Headers are combined with those from the `destination`, overwriting any shared names.

These are response headers, sent back to the browser. To change the request sent to the destination, use [`request`](#request-headers-and-cookies).

### Request Headers and Cookies

When a rule’s `destination` is anything other than our CDN or one of the environment’s own [domains](domains.md), the gateway forwards only these headers from the visitor’s request:

- `Content-Type`, `Content-Encoding`, and `Content-Language`
- `Range`
- `If-Match`, `If-None-Match`, `If-Modified-Since`, `If-Unmodified-Since`, and `If-Range`

To send other request headers, add a `request` key to the rule.

This example proxies a Google tag gateway path through your own domain, and forwards the Google Analytics cookies plus the visitor’s user agent, IP address, and location:

```yml
rewrites:
  - pattern:
      pathname: '/abc123{/*}?'
    destination: 'https://G-XXXXXXX.fps.goog/abc123/{matches.pathname.groups.0}{request.url.search}'
    request:
      cookies: [_ga, _ga_XXXXXXX]
      headers:
        User-Agent: '{request.headers.user-agent}'
        X-Forwarded-For: '{request.headers.cf-connecting-ip}'
        X-Forwarded-Country: '{request.cf.country}'
        X-Forwarded-Region: '{request.cf.regionCode}'
```

The `request` options only apply to these destinations. The gateway doesn’t cache responses for rules that use them, and returns the destination’s redirects to the browser instead of following them.

#### Cookies

`request.cookies` is a list of cookie names. The gateway sends each one with the raw value the visitor’s browser sent. It leaves out cookies the browser didn’t send, and cookies with a name or value that isn’t valid in a `Cookie` header.

#### Headers

`request.headers` maps header names to values. Values are parsed as templates, using the same placeholders as a [`destination`](#destinations), plus two objects that only header templates can read:

- `request.cookies`: The visitor’s cookies, by name, with the raw values the browser sent. Put names that contain dots in brackets, like `{request.cookies["app.id"]}`.
- `request.cf`: [Request data from Cloudflare](https://developers.cloudflare.com/workers/runtime-apis/request/#incomingrequestcfproperties), such as `country`, `regionCode`, and `city`.

```yml
headers:
  # Replaces the visitor's Content-Type header
  Content-Type: 'application/json'
  # Not sent when the visitor has no `_ga` cookie
  X-Client-Id: '{request.cookies._ga}'
  # Not sent, because `request.cf` is an object
  X-Location: '{request.cf}'
```

Rules can’t set these headers, and the gateway skips them:

- `Host`, `Content-Length`, `Accept-Encoding`, and `Expect`
- Hop-by-hop headers, like `Connection`, `Keep-Alive`, `Transfer-Encoding`, and `Upgrade`
- `Cookie` (use [`request.cookies`](#cookies) instead)
- `Signature`, `Signature-Input`, and `Signature-Agent`
- Any header starting with `cf-`, `x-cf-`, `x-gateway-`, `x-amz-`, or `x-amzn-`, except `CF-Access-Client-Id` and `CF-Access-Client-Secret` (for destinations behind [Cloudflare Access](https://developers.cloudflare.com/cloudflare-one/identity/service-tokens/))
