.DEFAULT_GOAL := help

# The tests run as you, so that the reports are yours and not root's.
export RUN_AS := $(shell id -u):$(shell id -g)
REPORTS := playwright-report test-results allure-results

.PHONY: help apps up test down

help: ## Show the available commands
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F ':.*## ' '{printf "  %-6s %s\n", $$1, $$2}'

apps:
	git submodule update --init

up: apps ## Start the application and wait until it is ready
	docker compose up --build --detach --wait

# Docker would create missing report folders as root.
test: up ## Run the suite in all three browsers, or a part of it with ARGS="--grep @smoke"
	mkdir -p $(REPORTS)
	docker compose build tests
	docker compose run --rm tests $(ARGS)

down: ## Stop the application and keep its data
	docker compose --profile tests down
