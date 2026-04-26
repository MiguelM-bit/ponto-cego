import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CreateIdea } from "@/components/CreateIdea";

describe("CreateIdea", () => {
  const setup = (props: Partial<React.ComponentProps<typeof CreateIdea>> = {}) => {
    const onSubmit = jest.fn();
    const result = render(<CreateIdea onSubmit={onSubmit} {...props} />);
    return { onSubmit, ...result };
  };

  it("renders the form with placeholder inputs", () => {
    setup();
    expect(screen.getByPlaceholderText("Nome")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Escreva aqui...")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Tags")).toBeInTheDocument();
  });

  it("renders the Publicar button", () => {
    setup();
    expect(screen.getByRole("button", { name: /Publicar/i })).toBeInTheDocument();
  });

  it("submit button is disabled initially (no content or name)", () => {
    setup();
    expect(screen.getByRole("button", { name: /Publicar/i })).toBeDisabled();
  });

  it("submit button is disabled when disabled prop is true", () => {
    setup({ disabled: true });
    expect(screen.getByRole("button", { name: /Publicar/i })).toBeDisabled();
  });

  it("shows character counter in the header", () => {
    setup();
    expect(screen.getByText("0/200")).toBeInTheDocument();
  });

  it("updates character counter as user types", async () => {
    setup();
    const textarea = screen.getByPlaceholderText("Escreva aqui...");
    await userEvent.type(textarea, "Hello");
    expect(screen.getByText("5/200")).toBeInTheDocument();
  });

  it("does not call onSubmit when content is empty", () => {
    const { onSubmit, container } = setup();
    const form = container.querySelector("form")!;
    fireEvent.submit(form);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("does not call onSubmit when display name is missing", async () => {
    const { onSubmit } = setup();
    const textarea = screen.getByPlaceholderText("Escreva aqui...");
    await userEvent.type(textarea, "Some idea content");
    // Type and confirm a tag
    const tagInput = screen.getByPlaceholderText("Tags");
    await userEvent.type(tagInput, "tag1{enter}");
    fireEvent.click(screen.getByRole("button", { name: /Publicar/i }));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("calls onSubmit with correct args when form is valid", async () => {
    const { onSubmit } = setup();

    const nameInput = screen.getByPlaceholderText("Nome");
    const textarea = screen.getByPlaceholderText("Escreva aqui...");
    const tagInput = screen.getByPlaceholderText("Tags");

    await userEvent.type(nameInput, "Test User");
    await userEvent.type(textarea, "My idea content");
    await userEvent.type(tagInput, "react{enter}");

    fireEvent.click(screen.getByRole("button", { name: /Publicar/i }));

    expect(onSubmit).toHaveBeenCalledWith(
      "My idea content",
      ["react"],
      "Test User",
      null
    );
  });

  it("clears the form after successful submission", async () => {
    const { onSubmit } = setup();

    const nameInput = screen.getByPlaceholderText("Nome");
    const textarea = screen.getByPlaceholderText("Escreva aqui...");
    const tagInput = screen.getByPlaceholderText("Tags");

    await userEvent.type(nameInput, "Test User");
    await userEvent.type(textarea, "My idea content");
    await userEvent.type(tagInput, "mytag{enter}");

    fireEvent.click(screen.getByRole("button", { name: /Publicar/i }));

    await waitFor(() => {
      expect(screen.getByPlaceholderText("Escreva aqui...")).toHaveValue("");
      expect(screen.getByPlaceholderText("Nome")).toHaveValue("");
    });
  });

  it("adds tag when Enter key is pressed in tag input", async () => {
    setup();
    const tagInput = screen.getByPlaceholderText("Tags");
    await userEvent.type(tagInput, "react{enter}");
    expect(screen.getByText("#react")).toBeInTheDocument();
  });

  it("adds tag when comma is typed in tag input", async () => {
    setup();
    const tagInput = screen.getByPlaceholderText("Tags");
    await userEvent.type(tagInput, "react,");
    expect(screen.getByText("#react")).toBeInTheDocument();
  });

  it("removes a tag when the remove button is clicked", async () => {
    setup();
    const tagInput = screen.getByPlaceholderText("Tags");
    await userEvent.type(tagInput, "react{enter}");
    expect(screen.getByText("#react")).toBeInTheDocument();

    const removeButton = screen.getByRole("button", { name: "Remove tag react" });
    fireEvent.click(removeButton);

    expect(screen.queryByText("#react")).not.toBeInTheDocument();
  });

  it("shows 'Login obrigatório' hint when disabled", () => {
    setup({ disabled: true });
    expect(screen.getByText("Login obrigatório")).toBeInTheDocument();
  });

  it("shows 'Tag obrigatória' hint when not disabled and no tags", () => {
    setup();
    expect(screen.getByText("Tag obrigatória")).toBeInTheDocument();
  });

  it("shows 'Defina um nome anônimo' hint when display name is empty", () => {
    setup();
    expect(screen.getByText("Defina um nome anônimo")).toBeInTheDocument();
  });

  it("shows 'Máximo de 3 tags' hint when 3 tags are added", async () => {
    setup();
    const tagInput = screen.getByPlaceholderText("Tags");
    await userEvent.type(tagInput, "a{enter}");
    await userEvent.type(tagInput, "b{enter}");
    await userEvent.type(tagInput, "c{enter}");
    expect(screen.getByText("Máximo de 3 tags")).toBeInTheDocument();
  });

  it("renders Clear button in default variant", () => {
    setup({ variant: "default" });
    expect(screen.getByRole("button", { name: /Clear/i })).toBeInTheDocument();
  });

  it("does not render Clear button in compact variant", () => {
    setup({ variant: "compact" });
    expect(screen.queryByRole("button", { name: /Clear/i })).not.toBeInTheDocument();
  });

  it("Clear button resets all fields", async () => {
    setup();

    const nameInput = screen.getByPlaceholderText("Nome");
    const textarea = screen.getByPlaceholderText("Escreva aqui...");
    const tagInput = screen.getByPlaceholderText("Tags");

    await userEvent.type(nameInput, "Test User");
    await userEvent.type(textarea, "Some content");
    await userEvent.type(tagInput, "tag1{enter}");

    const clearButton = screen.getByRole("button", { name: /Clear/i });
    fireEvent.click(clearButton);

    expect(nameInput).toHaveValue("");
    expect(textarea).toHaveValue("");
    expect(screen.queryByText("#tag1")).not.toBeInTheDocument();
  });
});
