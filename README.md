# angular-articles

Runnable examples for my articles on Angular, published on [Medium](https://medium.com/@dineeek).
Each folder belongs to one article and holds the code the article shows, plus the checks it describes.

All code here is invented for the articles. Names, domains and data are made up.

## Articles

| Folder | Article |
|-|-|
| [`01-template-check-matrix`](01-template-check-matrix) | [Which check catches which Angular template bug? I tested eight](https://medium.com/@dineeek/which-check-catches-which-angular-template-bug-i-tested-eight-32b7092272df) |
| [`03-rxjs-traps`](03-rxjs-traps) | [When concatMap reads your state later than you think](https://medium.com/@dineeek/when-concatmap-reads-your-state-later-than-you-think-60d374064668) |
| [`07-call-state-feature`](07-call-state-feature) | [I put request data inside the union. signalStore changed my mind](https://medium.com/@dineeek/i-put-request-data-inside-the-union-signalstore-changed-my-mind-2d7192d66894) |
| [`08-server-has-final-say`](08-server-has-final-say) | When server validation rejects a change, return to the last accepted state (publishes 22 Dec 2026) |
| [`11-lost-in-the-merge`](11-lost-in-the-merge) | [How one merge deleted shipped features and every check stayed green](https://medium.com/@dineeek/how-one-merge-deleted-shipped-features-and-every-check-stayed-green-7af06a88b572) |
| [`19-split-store-features`](19-split-store-features) | [Three ways to split a signalStore across files. With two features in one store, two of them can fail in the compiler or the linter](https://medium.com/@dineeek/three-ways-to-split-a-signalstore-across-files-adadfc89a376) |
| [`20-where-to-create-a-resource`](20-where-to-create-a-resource) | Where to create an Angular resource: component, service or store (publishes 5 Jan 2027) |

## Run it

Angular 22.2, TypeScript 6.0, pnpm.

```bash
pnpm install
pnpm ng test template-check-matrix --watch=false
pnpm ng build call-state
pnpm ng lint lost-in-the-merge
```

Each folder has its own README with the steps for that article.
