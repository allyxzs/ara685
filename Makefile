.PHONY: build test demo grafico serve assets check clean

build:
	./bin/ara685 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara685 demo

grafico:
	./bin/ara685 grafico > assets/grafico.svg

serve:
	./bin/ara685 serve

assets:
	python3 tools/gerar_assets.py

check: test
	./bin/ara685 grafico > /tmp/ara685-grafico-check.svg
	diff assets/grafico.svg /tmp/ara685-grafico-check.svg
	./bin/ara685 demo > /dev/null
	./bin/ara685 simular exemplo/biblioteca.json --macro comecar-o-dia --param projeto=ara685 --param modo=foco > /dev/null
	./bin/ara685 validar exemplo/biblioteca.json > /dev/null

clean:
	rm -rf node_modules dist
